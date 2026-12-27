import { encodeBase64 } from "@sgx4u/string";
import { defaultPasswordIterations } from "../constants/password.constant.js";
import {
    assertIterations,
    assertPassword,
    derivePasswordHash,
} from "../utils/password.util.js";
import type { HashPasswordArgumentsType } from "./hash-password.type.js";

/**
 * Hashes a password with PBKDF2-SHA-256 into one string to store.
 *
 * The string is `$pbkdf2-sha256$i=600000$salt$hash`, with a random 16-byte
 * salt and a 32-byte hash in Base64 without padding, so hashing one password
 * twice gives two strings. The password is normalised to Unicode NFC. Check
 * its length and strength before; an empty password is hashed like any other.
 *
 * @throws {RangeError} When `iterations` is not a whole number from 1000 to
 * 10000000, or the password is not text or has more than 4096 characters.
 * @throws {Error} When `crypto.subtle` is missing, or the runtime refuses the
 * count, as Cloudflare Workers does above 100000.
 *
 * @example
 * (await hashPassword({ password: "correct horse" })).startsWith("$pbkdf2-sha256$i=600000$") // true
 * @see {@link verifyPassword} Checks a password against the string.
 */
export async function hashPassword({
    password,
    iterations = defaultPasswordIterations,
}: HashPasswordArgumentsType): Promise<string> {
    assertIterations("hashPassword", iterations);
    assertPassword("hashPassword", password);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivePasswordHash({
        functionName: "hashPassword",
        password,
        salt,
        iterations,
        byteLength: 32,
    });

    return `$pbkdf2-sha256$i=${iterations}$${writePart(salt)}$${writePart(hash)}`;
}

/** Writes bytes as Base64 without padding, as the PHC string format does. */
function writePart(bytes: Uint8Array): string {
    return encodeBase64(bytes).replace(/=+$/, "");
}
