import type { JwtAlgorithmType } from "../types/jwt.type.js";

/** How Web Crypto and a JSON Web Key name an algorithm. */
export type AlgorithmDetailsType = {
    /** The key type of a JSON Web Key. */
    keyType: "oct" | "RSA" | "EC" | "OKP";
    /** The curve of a JSON Web Key, for `EC` and `OKP`. */
    curve?: string;
    /** What `importKey` takes, and what the algorithm of a key must hold. */
    key: { name: string; hash?: string; namedCurve?: string };
    /** What `sign` and `verify` take. */
    signature: { name: string; hash?: string; saltLength?: number };
};

const algorithms: ReadonlyMap<string, AlgorithmDetailsType> =
    /* @__PURE__ */ (() =>
        new Map<JwtAlgorithmType, AlgorithmDetailsType>([
            ["HS256", createHmac("SHA-256")],
            ["HS384", createHmac("SHA-384")],
            ["HS512", createHmac("SHA-512")],
            ["RS256", createRsa("SHA-256")],
            ["RS384", createRsa("SHA-384")],
            ["RS512", createRsa("SHA-512")],
            ["PS256", createRsaPss("SHA-256", 32)],
            ["PS384", createRsaPss("SHA-384", 48)],
            ["PS512", createRsaPss("SHA-512", 64)],
            ["ES256", createEcdsa("SHA-256", "P-256")],
            ["ES384", createEcdsa("SHA-384", "P-384")],
            ["ES512", createEcdsa("SHA-512", "P-521")],
            ["EdDSA", createEd25519()],
            ["Ed25519", createEd25519()],
        ]))();

/**
 * Gives what Web Crypto needs for an algorithm of a JWT.
 *
 * @throws {RangeError} When the algorithm is none of the supported ones, such as `"none"`.
 */
export function getAlgorithmDetails(
    functionName: string,
    name: string,
    algorithm: string,
): AlgorithmDetailsType {
    const details = algorithms.get(algorithm);
    if (details !== undefined) return details;

    throw new RangeError(
        `${functionName}: ${name} must be one of ${[...algorithms.keys()].join(", ")}, received ${String(algorithm)}`,
    );
}

/** Describes HMAC with a hash. */
function createHmac(hash: string): AlgorithmDetailsType {
    return {
        keyType: "oct",
        key: { name: "HMAC", hash },
        signature: { name: "HMAC" },
    };
}

/** Describes RSA with PKCS #1 v1.5 padding and a hash. */
function createRsa(hash: string): AlgorithmDetailsType {
    const name = "RSASSA-PKCS1-v1_5";

    return { keyType: "RSA", key: { name, hash }, signature: { name } };
}

/** Describes RSA with PSS padding, whose salt is as long as the hash. */
function createRsaPss(hash: string, saltLength: number): AlgorithmDetailsType {
    const name = "RSA-PSS";

    return {
        keyType: "RSA",
        key: { name, hash },
        signature: { name, saltLength },
    };
}

/** Describes ECDSA on a curve with a hash. */
function createEcdsa(hash: string, namedCurve: string): AlgorithmDetailsType {
    const name = "ECDSA";

    return {
        keyType: "EC",
        curve: namedCurve,
        key: { name, namedCurve },
        signature: { name, hash },
    };
}

/** Describes Ed25519. */
function createEd25519(): AlgorithmDetailsType {
    const name = "Ed25519";

    return {
        keyType: "OKP",
        curve: name,
        key: { name },
        signature: { name },
    };
}
