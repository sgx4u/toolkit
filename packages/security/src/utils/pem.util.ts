import { decodeBase64ToBytes } from "@sgx4u/string";

/** The bytes of a PEM key and the format Web Crypto reads them in. */
type PemKeyType = {
    format: "pkcs8" | "spki";
    bytes: Uint8Array<ArrayBuffer>;
};

/** Version 0 and the algorithm `rsaEncryption`, which wrap an RSA key in PKCS #8. */
const rsaKeyPrefix = [
    0x02, 0x01, 0x00, 0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7,
    0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
];

/** Tells whether a text is a PEM key and not a secret. */
export function isPem(text: string): boolean {
    return text.trimStart().startsWith("-----BEGIN");
}

/**
 * Reads a PEM key: `PRIVATE KEY` (PKCS #8), `RSA PRIVATE KEY` (PKCS #1, as
 * GitHub gives for an app) or `PUBLIC KEY` (SPKI).
 *
 * A `\n` written as two characters, as in many environment variables, is read
 * as a line break.
 *
 * @throws {RangeError} When the text is another kind of PEM or is damaged.
 */
export function readPem(functionName: string, text: string): PemKeyType {
    const match =
        /^\s*-----BEGIN ([A-Z0-9 ]{1,40})-----([^-]*)-----END \1-----\s*$/.exec(
            text.replaceAll("\\r", "").replaceAll("\\n", "\n"),
        );
    const label = match?.[1];
    const bytes = decodeBase64ToBytes(match?.[2] ?? "");
    if (label === undefined || bytes === undefined || bytes.length === 0) {
        throw new RangeError(
            `${functionName}: key must be one whole PEM key, without a password, received a text that starts with -----BEGIN and is not`,
        );
    }

    if (label === "PRIVATE KEY") return { format: "pkcs8", bytes };
    if (label === "PUBLIC KEY") return { format: "spki", bytes };
    if (label === "RSA PRIVATE KEY") {
        const wrapped = [...rsaKeyPrefix, ...writeElement(0x04, bytes)];

        return {
            format: "pkcs8",
            bytes: new Uint8Array(writeElement(0x30, wrapped)),
        };
    }

    throw new RangeError(
        `${functionName}: key must be a PEM of the kind PRIVATE KEY, RSA PRIVATE KEY or PUBLIC KEY, received ${label}; openssl pkcs8 -topk8 -nocrypt converts a private key, and openssl x509 -pubkey -noout reads the public key of a certificate`,
    );
}

/**
 * Writes one DER element: its tag, its length in two bytes and its content. The
 * keys that are read fill 256 bytes or more, where DER takes no shorter length.
 */
function writeElement(tag: number, content: ArrayLike<number>): number[] {
    const { length } = content;

    return [tag, 0x82, length >> 8, length & 0xff, ...Array.from(content)];
}
