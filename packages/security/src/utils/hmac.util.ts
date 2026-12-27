import { getSubtleCrypto } from "./subtle.util.js";

/** The arguments of `computeHmac`. */
type ComputeHmacArgumentsType = {
    functionName: string;
    data: Uint8Array<ArrayBuffer>;
    secret: Uint8Array<ArrayBuffer>;
    algorithm: "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512";
};

/**
 * Gives the HMAC of data under a secret.
 *
 * @throws {Error} When `crypto.subtle` is missing.
 */
export async function computeHmac({
    functionName,
    data,
    secret,
    algorithm,
}: ComputeHmacArgumentsType): Promise<Uint8Array<ArrayBuffer>> {
    const subtle = getSubtleCrypto(functionName);
    const key = await subtle.importKey(
        "raw",
        secret,
        { name: "HMAC", hash: algorithm },
        false,
        ["sign"],
    );

    return new Uint8Array(await subtle.sign("HMAC", key, data));
}
