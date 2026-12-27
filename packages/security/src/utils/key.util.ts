import { decodeBase64UrlToBytes } from "@sgx4u/string";
import type {
    JwkType,
    JwtCryptoKeyType,
    JwtKeyType,
} from "../types/jwt.type.js";
import { getAlgorithmDetails } from "./algorithm.util.js";
import type { AlgorithmDetailsType } from "./algorithm.util.js";
import { isPem, readPem } from "./pem.util.js";
import { getSubtleCrypto } from "./subtle.util.js";
import type { CryptoKeyType } from "./subtle.util.js";

/** The shortest secret and the smallest RSA key that are accepted. */
const minimumSecretBytes = 32;
const minimumRsaBits = 2048;

/** The members of a JSON Web Key that only its private half has. */
const privateMembers = ["d", "p", "q", "dp", "dq", "qi", "oth"];

/** The arguments of `importJwtKey`. */
type ImportJwtKeyArgumentsType = {
    functionName: string;
    key: JwtKeyType;
    algorithm: string;
    usage: "sign" | "verify";
};

/**
 * Turns a key in any accepted form into the key Web Crypto uses for one
 * algorithm.
 *
 * A key never works for an algorithm of another kind: a PEM text is refused as
 * a shared secret, which stops a token signed with `HS256` and the text of a
 * public key.
 *
 * @throws {RangeError} When the key does not suit the algorithm or the usage, or is too weak. The message never holds the key.
 * @throws {Error} When `crypto.subtle` is missing.
 */
export async function importJwtKey({
    functionName,
    key,
    algorithm,
    usage,
}: ImportJwtKeyArgumentsType): Promise<CryptoKeyType> {
    const details = getAlgorithmDetails(functionName, "algorithm", algorithm);
    const subtle = getSubtleCrypto(functionName);
    const fail = (requirement: string): never => {
        throw new RangeError(
            `${functionName}: key must be ${requirement} for ${algorithm}, received ${describeKey(key)}`,
        );
    };

    if (isCryptoKey(key)) {
        return suitsAlgorithm(key, details) && key.usages.includes(usage)
            ? checkStrength(key as CryptoKeyType, fail)
            : fail(`a CryptoKey that can ${usage}`);
    }

    try {
        if (details.keyType === "oct") {
            const secret = readSecret(functionName, key);
            if (secret === undefined || holdsPem(secret))
                return fail("a shared secret");
            if (secret.length < minimumSecretBytes) {
                return fail(`at least ${minimumSecretBytes} bytes`);
            }

            return await subtle.importKey("raw", secret, details.key, false, [
                usage,
            ]);
        }

        const kind = usage === "sign" ? "a private key" : "a public key";
        if (typeof key === "string" && isPem(key)) {
            const { format, bytes } = readPem(functionName, key);
            if ((format === "pkcs8") !== (usage === "sign")) return fail(kind);
            const imported = await subtle.importKey(
                format,
                bytes,
                details.key,
                false,
                [usage],
            );

            return checkStrength(imported, fail);
        }
        if (isJwk(key) && suitsJwk(key, details)) {
            if (usage === "sign" && key["d"] === undefined) return fail(kind);
            const imported = await subtle.importKey(
                "jwk",
                pickJwkMembers(key, usage),
                details.key,
                false,
                [usage],
            );

            return checkStrength(imported, fail);
        }

        return fail(kind);
    } catch (error) {
        // The error of Web Crypto for a damaged key or a missing algorithm
        // differs from one runtime to the next.
        if (error instanceof RangeError) throw error;

        return fail("a whole key of the right kind, on a runtime that has it,");
    }
}

/** Tells whether the type and the curve of a JSON Web Key are the ones of an algorithm. */
export function suitsJwk(jwk: JwkType, details: AlgorithmDetailsType): boolean {
    return (
        jwk.kty === details.keyType &&
        (details.curve === undefined || jwk["crv"] === details.curve)
    );
}

/** Tells whether a value is a JSON Web Key. */
export function isJwk(value: unknown): value is JwkType {
    return (
        typeof value === "object" &&
        value !== null &&
        typeof (value as JwkType).kty === "string"
    );
}

/** Tells whether a key is one of Web Crypto, also one of another realm. */
function isCryptoKey(key: unknown): key is JwtCryptoKeyType {
    return (
        typeof key === "object" &&
        key !== null &&
        !isJwk(key) &&
        Array.isArray((key as JwtCryptoKeyType).usages)
    );
}

/** Tells whether a `CryptoKey` was made for an algorithm. */
function suitsAlgorithm(
    key: JwtCryptoKeyType,
    { key: wanted }: AlgorithmDetailsType,
): boolean {
    const { name, hash, namedCurve } = key.algorithm as {
        name: string;
        hash?: { name: string };
        namedCurve?: string;
    };

    return (
        name === wanted.name &&
        hash?.name === wanted.hash &&
        namedCurve === wanted.namedCurve
    );
}

/**
 * Tells whether a secret is the text of a key, also inside quotes or under a
 * comment. The text of a public key is known to everyone, so whoever has it
 * could sign.
 */
function holdsPem(secret: Uint8Array): boolean {
    return new TextDecoder().decode(secret).includes("-----BEGIN");
}

/** Refuses a secret or an RSA key that is too small to be safe. */
function checkStrength(
    key: CryptoKeyType,
    fail: (requirement: string) => never,
): CryptoKeyType {
    const { modulusLength, length } = key.algorithm as {
        modulusLength?: number;
        length?: number;
    };
    if (length !== undefined && length < minimumSecretBytes * 8) {
        return fail(`at least ${minimumSecretBytes} bytes`);
    }

    return modulusLength !== undefined && modulusLength < minimumRsaBits
        ? fail(`an RSA key of at least ${minimumRsaBits} bits`)
        : key;
}

/** Gives the bytes of a shared secret, or `undefined` for a key of another kind. */
function readSecret(
    functionName: string,
    key: Exclude<JwtKeyType, JwtCryptoKeyType>,
): Uint8Array<ArrayBuffer> | undefined {
    if (typeof key === "string") {
        return isPem(key) ? undefined : new TextEncoder().encode(key);
    }
    if (ArrayBuffer.isView(key)) return new Uint8Array(key);
    if (!isJwk(key) || key.kty !== "oct") return undefined;

    return readJwkSecret(functionName, key);
}

/** Reads the secret of an `oct` key. */
function readJwkSecret(
    functionName: string,
    jwk: JwkType,
): Uint8Array<ArrayBuffer> {
    const bytes =
        typeof jwk["k"] === "string"
            ? decodeBase64UrlToBytes(jwk["k"])
            : undefined;
    if (bytes !== undefined) return bytes;

    throw new RangeError(
        `${functionName}: key must hold its secret in k as URL-safe Base64, received a JSON Web Key without it`,
    );
}

/** Copies the members Web Crypto needs, so `use`, `alg` and `key_ops` of an issuer do not matter, and only the public half for a check. */
function pickJwkMembers(
    jwk: JwkType,
    usage: "sign" | "verify",
): Record<string, unknown> {
    const names = ["kty", "crv", "x", "y", "n", "e"];
    if (usage === "sign") names.push(...privateMembers);

    return Object.fromEntries(
        names
            .filter((name) => jwk[name] !== undefined)
            .map((name) => [name, jwk[name]]),
    );
}

/** Says what kind of key was given, and nothing of what it holds. */
function describeKey(key: unknown): string {
    if (typeof key === "string") {
        if (!isPem(key)) {
            return `a text of ${new TextEncoder().encode(key).length} bytes`;
        }

        return `a PEM ${/^\s*-----BEGIN ([A-Z0-9 ]{1,40})-----/.exec(key)?.[1] ?? "text"}`;
    }
    if (ArrayBuffer.isView(key)) return `${key.byteLength} bytes`;
    if (isCryptoKey(key)) {
        return `a ${key.type} CryptoKey of ${key.algorithm.name}`;
    }
    if (isJwk(key)) return `a JSON Web Key of the type ${key.kty}`;

    if (key === null) return "null";

    return typeof key === "object" ? "an object without kty" : typeof key;
}
