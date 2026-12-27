import { encodeBase32 } from "@sgx4u/string";

/**
 * Creates a random secret for an authenticator app, as 32 Base32 characters.
 *
 * It holds 160 random bits, the length RFC 4226 recommends. Make one for each
 * account and store it encrypted.
 *
 * @example
 * createOneTimePasswordSecret().length // 32
 * @see {@link formatOneTimePasswordUri} Writes the QR code text for the secret.
 * @see {@link verifyTotpCode} Checks the code the app shows.
 * @see {@link encryptText} Encrypts the secret for storage.
 */
export function createOneTimePasswordSecret(): string {
    return encodeBase32(crypto.getRandomValues(new Uint8Array(20)));
}
