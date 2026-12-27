import { encodeBase64Url } from "@sgx4u/string";

/**
 * Creates a random AES-256 key as 43 characters of URL-safe Base64, ready for
 * an environment variable.
 *
 * Make it once and keep it with your other secrets; data encrypted with a lost
 * key cannot be read back.
 *
 * @example
 * generateEncryptionKey().length // 43
 * @see {@link encryptText} Encrypts with the key.
 */
export function generateEncryptionKey(): string {
    return encodeBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}
