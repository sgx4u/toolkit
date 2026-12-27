import { decodeBase64ToBytes } from "@sgx4u/string";
import {
    defaultPasswordIterations,
    maximumPasswordIterations,
    maximumPasswordLength,
} from "../constants/password.constant.js";
import { isEqualConstantTime } from "../is-equal-constant-time/is-equal-constant-time.js";
import {
    assertIterations,
    derivePasswordHash,
} from "../utils/password.util.js";
import type {
    VerifyPasswordArgumentsType,
    VerifyPasswordResultType,
} from "./verify-password.type.js";

/** The parts of a stored hash string. */
type PasswordHashType = {
    iterations: number;
    salt: Uint8Array<ArrayBuffer>;
    hash: Uint8Array<ArrayBuffer>;
};

/**
 * Checks a password against a string `hashPassword` returned.
 *
 * The count and the salt are read from the string, and the hashes are compared
 * in constant time. A string of another form, or one that asks for more than
 * 10000000 iterations, gives `"unreadableHash"` without any work, so a planted
 * string cannot hold the processor for minutes. A password of more than 4096
 * characters is wrong without any work too, because `hashPassword` refuses it.
 * Limit sign-in attempts too.
 *
 * @throws {RangeError} When `iterations` is not a whole number from 1000 to
 * 10000000.
 * @throws {Error} When `crypto.subtle` is missing, or the runtime refuses the
 * count of the string.
 *
 * @example
 * await verifyPassword({ password: "password", hash: "$pbkdf2-sha256$i=1000$c2FsdHNhbHRzYWx0c2FsdA$8nX7hwFEzIB8aPajJTYK8weHQc5Ngz0pFVAKvSu4jQA", iterations: 1000 }) // { isValid: true, needsRehash: false }
 * await verifyPassword({ password: "password", hash: "not a hash" }) // { isValid: false, reason: "unreadableHash" }
 * @see {@link hashPassword} Makes the string.
 */
export async function verifyPassword({
    password,
    hash,
    iterations = defaultPasswordIterations,
}: VerifyPasswordArgumentsType): Promise<VerifyPasswordResultType> {
    assertIterations("verifyPassword", iterations);
    const stored = readHash(hash);
    if (stored === undefined) {
        return { isValid: false, reason: "unreadableHash" };
    }

    // A request may hold no password, or something else in its place.
    if (
        typeof password !== "string" ||
        password.length > maximumPasswordLength
    ) {
        return { isValid: false, reason: "wrongPassword" };
    }

    const derived = await derivePasswordHash({
        functionName: "verifyPassword",
        password,
        salt: stored.salt,
        iterations: stored.iterations,
        byteLength: stored.hash.length,
    });
    if (!isEqualConstantTime({ value: derived, expected: stored.hash })) {
        return { isValid: false, reason: "wrongPassword" };
    }

    return {
        isValid: true,
        needsRehash:
            stored.iterations < iterations ||
            stored.salt.length < 16 ||
            stored.hash.length < 32,
    };
}

/**
 * Reads a stored hash string. A hash is 16 to 32 bytes, one SHA-256 block: a
 * longer one would multiply the work of the count.
 */
function readHash(text: string): PasswordHashType | undefined {
    const match =
        /^\$pbkdf2-sha256\$i=([1-9]\d{0,7})\$([A-Za-z0-9+/]{1,128})\$([A-Za-z0-9+/]{22,43})$/.exec(
            text,
        );
    if (match === null) return undefined;

    const iterations = Number(match[1]);
    const salt = decodeBase64ToBytes(match[2]!);
    const hash = decodeBase64ToBytes(match[3]!);
    if (iterations > maximumPasswordIterations || !salt || !hash) {
        return undefined;
    }

    return { iterations, salt, hash };
}
