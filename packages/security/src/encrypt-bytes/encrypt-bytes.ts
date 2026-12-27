import { toBytes } from "../utils/bytes.util.js";
import { encryptWithSecret } from "../utils/encryption.util.js";
import type { EncryptBytesArgumentsType } from "./encrypt-bytes.type.js";

/**
 * Encrypts bytes with AES-256-GCM, such as a file before it is stored.
 *
 * With a `key`, the result is one version byte, a random 96-bit nonce and the
 * ciphertext with its tag, 29 bytes more than the input. With a `password`, it
 * also holds the iteration count and a random 16-byte salt, 49 bytes more than
 * the input, and the password alone opens it. The key of a password is derived
 * with PBKDF2-SHA-256 on every call, which is slow on purpose. A result can be
 * guessed at offline, so it is as safe as the password. All of it is held in
 * memory.
 *
 * @throws {RangeError} When not exactly one of `key` and `password` is given,
 * the key is not 32 bytes of Base64, the password is not text or has more than
 * 4096 characters, `iterations` is not a whole number from 1000 to 10000000,
 * or `bytes` or `context` is not text or bytes.
 * @throws {Error} When `crypto.subtle` is missing, or the runtime refuses the
 * iteration count, as Cloudflare Workers does above 100000.
 *
 * @example
 * (await encryptBytes({ bytes: new Uint8Array(3), key: generateEncryptionKey() })).length // 32
 * (await encryptBytes({ bytes: new Uint8Array(3), password: "correct horse" })).length // 52
 * @see {@link decryptBytes} Reads the bytes back.
 * @see {@link encryptText} Encrypts text.
 */
export async function encryptBytes({
    bytes,
    key,
    password,
    iterations,
    context = "",
}: EncryptBytesArgumentsType): Promise<Uint8Array<ArrayBuffer>> {
    return encryptWithSecret({
        functionName: "encryptBytes",
        bytes: toBytes(bytes, "encryptBytes", "bytes"),
        key,
        password,
        iterations,
        context,
    });
}
