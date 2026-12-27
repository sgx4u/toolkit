import { decodeBase64ToBytes, encodeBase64 } from "@sgx4u/string";
import type { CloudFrontSigningType } from "../types/cloudfront.type.js";
import {
    createArgumentError,
    describeValue,
    endOfYear9999,
} from "./argument.util.js";

/** March 1973 in milliseconds. A time in seconds is below it. */
const earliestTime = 100_000_000_000;

/** The DER `AlgorithmIdentifier` of an RSA key in PKCS#8. */
const rsaIdentifier = [
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01,
    0x01, 0x05, 0x00,
];
/** The DER `AlgorithmIdentifier` of a P-256 key in PKCS#8. */
const p256Identifier = [
    0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01, 0x06,
    0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07,
];

/** The checked conditions of a signature, with its times in seconds. */
export type CloudFrontConditions = {
    expires: number;
    starts: number | undefined;
    ipRange: string | undefined;
};

/**
 * Checks the key pair id and the times and address range of a signature.
 *
 * @throws {RangeError} When one of them would not give a working signature.
 */
export function readCloudFrontConditions(
    functionName: string,
    {
        keyPairId,
        expiresAt,
        startsAt,
        ipRange,
    }: Omit<CloudFrontSigningType, "privateKey">,
): CloudFrontConditions {
    if (typeof keyPairId !== "string" || !/^[A-Za-z0-9]+$/.test(keyPairId)) {
        throw createArgumentError(
            functionName,
            "keyPairId",
            "letters and digits",
            describeValue(keyPairId),
        );
    }

    const expires = readSeconds(functionName, "expiresAt", expiresAt);
    const starts =
        startsAt === undefined
            ? undefined
            : readSeconds(functionName, "startsAt", startsAt);
    if (starts !== undefined && starts >= expires) {
        throw createArgumentError(
            functionName,
            "startsAt",
            "at least a second before expiresAt",
            "a later moment or the same",
        );
    }

    if (ipRange !== undefined && !isIpv4Range(ipRange)) {
        throw createArgumentError(
            functionName,
            "ipRange",
            'an IPv4 range such as "192.0.2.0/24"',
            describeValue(ipRange),
        );
    }

    return { expires, starts, ipRange };
}

/**
 * Checks the URL pattern of a custom policy.
 *
 * @throws {RangeError} When it does not start as asked, holds other than
 * visible ASCII or has a `#`, which no request sends.
 */
export function assertPolicyResource(
    functionName: string,
    resource: string,
    start: RegExp,
    requirement: string,
): void {
    if (
        start.test(resource) &&
        /^[!-~]+$/.test(resource) &&
        !resource.includes("#")
    ) {
        return;
    }

    throw createArgumentError(
        functionName,
        "resource",
        `${requirement}, in visible ASCII, percent-encoded as the URL is and without a #fragment`,
        describeValue(resource),
    );
}

/**
 * Writes a policy statement without whitespace. With only an end time it is
 * the canned policy, byte for byte.
 */
export function formatPolicy(
    resource: string,
    { expires, starts, ipRange }: CloudFrontConditions,
): string {
    return JSON.stringify({
        Statement: [
            {
                Resource: resource,
                Condition: {
                    DateLessThan: { "AWS:EpochTime": expires },
                    DateGreaterThan:
                        starts === undefined
                            ? undefined
                            : { "AWS:EpochTime": starts },
                    IpAddress:
                        ipRange === undefined
                            ? undefined
                            : { "AWS:SourceIp": ipRange },
                },
            },
        ],
    });
}

/** Writes text or bytes in the Base64 alphabet of CloudFront. */
export function encodeCloudFrontBase64(value: string | Uint8Array): string {
    return encodeBase64(value).replace(/[+=/]/g, (character) =>
        character === "+" ? "-" : character === "=" ? "_" : "~",
    );
}

/**
 * Signs a policy with SHA-256 and gives the signature in the Base64 of
 * CloudFront: PKCS#1 v1.5 for an RSA key, DER for an ECDSA key.
 *
 * @throws {RangeError} When `privateKey` is not such a key.
 * @throws {Error} When `crypto.subtle` is missing.
 */
export async function signPolicy(
    functionName: string,
    privateKey: string,
    policy: string,
): Promise<string> {
    const subtle = globalThis.crypto?.subtle;
    if (subtle === undefined) {
        throw new Error(
            `${functionName}: crypto.subtle is not available; browsers give it only to secure contexts, which are HTTPS and localhost`,
        );
    }

    const key = await importPrivateKey(functionName, subtle, privateKey);
    const isRsa = key.algorithm.name === "RSASSA-PKCS1-v1_5";
    const signature = new Uint8Array(
        await subtle.sign(
            isRsa ? key.algorithm.name : { name: "ECDSA", hash: "SHA-256" },
            key,
            new TextEncoder().encode(policy),
        ),
    );

    return encodeCloudFrontBase64(
        isRsa ? signature : encodeDerSignature(signature),
    );
}

/** Gives a moment in whole seconds since 1970. */
function readSeconds(
    functionName: string,
    name: string,
    moment: Date | number,
): number {
    const time = typeof moment === "number" ? moment : moment.getTime();
    if (time >= earliestTime && time < endOfYear9999) {
        return Math.floor(time / 1000);
    }

    throw createArgumentError(
        functionName,
        name,
        "a Date or milliseconds since 1970, in the years 1973 to 9999",
        String(time),
    );
}

/** Tells whether a text is an IPv4 address with a prefix length. */
function isIpv4Range(text: string): boolean {
    const parts =
        /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(text);

    return (
        parts !== null &&
        parts.slice(1, 5).every((part) => Number(part) <= 255) &&
        Number(parts[5]) <= 32
    );
}

/**
 * Imports a PEM private key as an RSA or else an ECDSA P-256 signing key. A
 * PKCS#1 or SEC1 key is wrapped in PKCS#8, the only form Web Crypto reads.
 */
async function importPrivateKey(
    functionName: string,
    subtle: typeof globalThis.crypto.subtle,
    pem: string,
): Promise<CryptoKey> {
    const block =
        /-----BEGIN (RSA |EC |)PRIVATE KEY-----([A-Za-z0-9+/=\s]*)-----END \1PRIVATE KEY-----/.exec(
            pem,
        );
    const der = block === null ? undefined : decodeBase64ToBytes(block[2]!);
    if (der !== undefined) {
        const label = block![1];
        const data =
            label === ""
                ? der
                : wrapInPkcs8(
                      label === "EC " ? p256Identifier : rsaIdentifier,
                      der,
                  );
        for (const algorithm of [
            { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
            { name: "ECDSA", namedCurve: "P-256" },
        ]) {
            try {
                return await subtle.importKey("pkcs8", data, algorithm, false, [
                    "sign",
                ]);
            } catch {
                // The key is of the other kind, or of neither.
            }
        }
    }

    throw createArgumentError(
        functionName,
        "privateKey",
        "an RSA or ECDSA P-256 private key in PEM, without a passphrase",
        "something else",
    );
}

/** Writes a `PrivateKeyInfo` that holds a PKCS#1 or SEC1 key. */
function wrapInPkcs8(
    identifier: readonly number[],
    key: Uint8Array,
): Uint8Array<ArrayBuffer> {
    return encodeDer(0x30, [
        0x02,
        0x01,
        0x00,
        ...identifier,
        ...encodeDer(0x04, key),
    ]);
}

/**
 * Writes the two halves of an ECDSA signature, as Web Crypto gives them, as
 * the DER sequence of two integers that CloudFront reads.
 */
function encodeDerSignature(signature: Uint8Array): Uint8Array<ArrayBuffer> {
    const half = signature.length / 2;
    const integers = [
        signature.subarray(0, half),
        signature.subarray(half),
    ].flatMap((bytes) => {
        let start = 0;
        while (start < bytes.length - 1 && bytes[start] === 0) start += 1;
        const digits = [...bytes.subarray(start)];
        // A first bit that is set would make the integer negative.
        if (digits[0]! > 0x7f) digits.unshift(0);

        return [...encodeDer(0x02, digits)];
    });

    return encodeDer(0x30, integers);
}

/** Writes a DER value of at most 65535 bytes: its tag, length and content. */
function encodeDer(
    tag: number,
    content: ArrayLike<number>,
): Uint8Array<ArrayBuffer> {
    const { length } = content;
    const header =
        length < 0x80
            ? [tag, length]
            : length < 0x100
              ? [tag, 0x81, length]
              : [tag, 0x82, length >> 8, length & 0xff];
    const bytes = new Uint8Array(header.length + length);
    bytes.set(header);
    bytes.set(content, header.length);

    return bytes;
}
