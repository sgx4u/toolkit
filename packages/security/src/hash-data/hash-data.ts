import { toBytes } from "../utils/bytes.util.js";
import { encodeDigest } from "../utils/digest-text.util.js";
import { getSubtleCrypto } from "../utils/subtle.util.js";
import type { HashDataArgumentsType } from "./hash-data.type.js";

/**
 * Hashes text or bytes with SHA-2 and writes the digest as text.
 *
 * Text is hashed as UTF-8. Equal input always gives the same digest, so this
 * is for checksums, cache keys and change checks. A plain hash is not for
 * passwords, and anyone can make one for changed data.
 *
 * @throws {RangeError} When `data` is not text or bytes.
 * @throws {Error} When `crypto.subtle` is missing, as on a page served over
 * plain HTTP.
 *
 * @example
 * await hashData({ data: "abc" }) // "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
 * await hashData({ data: "abc", encoding: "base64url" }) // "ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0"
 * @see {@link signHmac} Signs data with a secret.
 * @see {@link hashPassword} Hashes a password.
 */
export async function hashData({
    data,
    algorithm = "SHA-256",
    encoding = "hex",
}: HashDataArgumentsType): Promise<string> {
    const digest = await getSubtleCrypto("hashData").digest(
        algorithm,
        toBytes(data, "hashData", "data"),
    );

    return encodeDigest(new Uint8Array(digest), encoding);
}
