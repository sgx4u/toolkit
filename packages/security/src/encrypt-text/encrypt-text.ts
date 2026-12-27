import { encodeBase64Url } from "@sgx4u/string";
import { toBytes } from "../utils/bytes.util.js";
import { encryptWithSecret } from "../utils/encryption.util.js";
import type { EncryptTextArgumentsType } from "./encrypt-text.type.js";

/**
 * Encrypts a text with AES-256-GCM into one string, such as for a database
 * column.
 *
 * With a `key`, the result is `v1.` and URL-safe Base64 of a random 96-bit
 * nonce and the ciphertext with its tag. With random nonces, change the key
 * before 4 billion encryptions.
 *
 * With a `password`, the result is `v2.` and also holds the iteration count and
 * a random 16-byte salt, so the password alone opens it. The key is derived
 * with PBKDF2-SHA-256 on every call, which is slow on purpose: use a `key` for
 * many values, such as database columns. A result can be guessed at offline, so
 * it is as safe as the password.
 *
 * Encrypting the same text twice gives two results. The length of the text
 * shows.
 *
 * @throws {RangeError} When not exactly one of `key` and `password` is given,
 * `text` or `context` is not text, `text` ends or is cut inside a character
 * such as an emoji, so it could not be given back, the key is not 32 bytes of
 * Base64, the password is not text or has more than 4096 characters, or
 * `iterations` is not a whole number from 1000 to 10000000.
 * @throws {Error} When `crypto.subtle` is missing, or the runtime refuses the
 * iteration count, as Cloudflare Workers does above 100000.
 *
 * @example
 * (await encryptText({ text: "secret", key: generateEncryptionKey() })).startsWith("v1.") // true
 * (await encryptText({ text: "secret", password: "correct horse" })).startsWith("v2.") // true
 * @see {@link decryptText} Reads the text back.
 * @see {@link encryptBytes} Encrypts bytes.
 * @see {@link generateEncryptionKey} Creates a key.
 */
export async function encryptText({
    text,
    key,
    password,
    iterations,
    context = "",
}: EncryptTextArgumentsType): Promise<string> {
    // Half of a surrogate pair has no bytes of its own and would be lost.
    if (/\p{Surrogate}/u.test(text)) {
        throw new RangeError(
            "encryptText: text must be whole characters, received text cut inside one",
        );
    }

    const encrypted = await encryptWithSecret({
        functionName: "encryptText",
        bytes: toBytes(text, "encryptText", "text"),
        key,
        password,
        iterations,
        context,
    });

    // The version byte is written as text in front.
    return `v${encrypted[0]}.${encodeBase64Url(encrypted.subarray(1))}`;
}
