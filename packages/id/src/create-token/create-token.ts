import { encodeBase64Url, encodeHex } from "@sgx4u/string";
import { readInteger } from "../utils/integer.util.js";
import { readRandomBytes } from "../utils/random.util.js";
import type { CreateTokenArgumentsType } from "./create-token.type.js";

/**
 * Creates a random token nobody can guess, such as for a password reset link.
 *
 * The bytes come from the secure random source. The default, 32 bytes, is 43
 * characters of URL-safe Base64 or 64 of hex. Store a hash of a token that
 * signs someone in, not the token itself.
 *
 * @throws {RangeError} When `byteLength` is not from 1 to 65536.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createToken({
 *     byteLength: 4,
 *     encoding: "hex",
 *     random: (byteLength) => new Uint8Array(byteLength).fill(255),
 * }) // "ffffffff"
 * @see {@link createNanoId} An id of a given length and alphabet.
 */
export function createToken({
    byteLength = 32,
    encoding = "base64url",
    random,
}: CreateTokenArgumentsType = {}): string {
    const functionName = "createToken";
    const bytes = readRandomBytes({
        byteLength: readInteger({
            functionName,
            name: "byteLength",
            value: byteLength,
            minimum: 1,
            maximum: 65_536,
        }),
        functionName,
        random,
    });

    return encoding === "hex" ? encodeHex(bytes) : encodeBase64Url(bytes);
}
