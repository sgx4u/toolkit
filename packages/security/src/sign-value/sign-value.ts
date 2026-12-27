import { createSignature } from "../utils/signature.util.js";
import type { SignValueArgumentsType } from "./sign-value.type.js";

/**
 * Signs a text, for a cookie or a link that must come back unchanged.
 *
 * The result is the value, a dot and an HMAC-SHA-256 signature. The value is
 * not hidden and the result does not expire. The same value, secret and
 * `context` give the same result. When one secret signs several kinds of
 * value, give each kind its own `context`, such as `"unsubscribe"`, so that one
 * cannot pass as another.
 *
 * @throws {RangeError} When `value` is not text or was cut inside a character,
 * such as an emoji, `context` is not text or bytes,
 * or the secret is not text or bytes or is shorter than 32 bytes.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await signValue({ value: "user:42", secret: "a".repeat(32) }) // "user:42.2HbdIXYlzMJr7LMBthrB9Blwj45MMmwNZogQiHq_BHk"
 * @see {@link verifySignedValue} Reads the value back.
 * @see {@link createSignedToken} Signs data that expires.
 */
export async function signValue({
    value,
    secret,
    context = "",
}: SignValueArgumentsType): Promise<string> {
    if (typeof value !== "string") {
        throw new RangeError(
            `signValue: value must be text, received ${typeof value}`,
        );
    }
    // Every half of a surrogate pair is signed as the same bytes, so one could
    // be changed into another.
    if (/\p{Surrogate}/u.test(value)) {
        throw new RangeError(
            "signValue: value must be whole characters, received text cut inside one",
        );
    }

    const signature = await createSignature({
        functionName: "signValue",
        purpose: "value",
        text: value,
        secret,
        context,
    });

    return `${value}.${signature}`;
}
