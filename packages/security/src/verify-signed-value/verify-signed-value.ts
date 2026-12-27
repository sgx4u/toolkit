import { isSignedByAny } from "../utils/signature.util.js";
import type { VerifySignedValueArgumentsType } from "./verify-signed-value.type.js";

/**
 * Gives the value of a signed text when its signature is right.
 *
 * It gives `undefined` when the value or the signature was changed, when no
 * secret matches, for another `context` than the value was signed with, and for
 * text `signValue` did not write. An empty value gives `""`, so test the result
 * against `undefined`.
 *
 * @throws {RangeError} When `context` is not text or bytes, or a secret is not
 * text or bytes or is shorter than 32 bytes.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await verifySignedValue({ signedValue: "user:42.2HbdIXYlzMJr7LMBthrB9Blwj45MMmwNZogQiHq_BHk", secret: "a".repeat(32) }) // "user:42"
 * await verifySignedValue({ signedValue: "user:43.2HbdIXYlzMJr7LMBthrB9Blwj45MMmwNZogQiHq_BHk", secret: "a".repeat(32) }) // undefined
 * @see {@link signValue} Signs a value.
 */
export async function verifySignedValue({
    signedValue,
    secret,
    oldSecrets = [],
    context = "",
}: VerifySignedValueArgumentsType): Promise<string | undefined> {
    // A request may hold no cookie, or something else in its place.
    const text = typeof signedValue === "string" ? signedValue : "";
    const dot = text.lastIndexOf(".");
    const value = text.slice(0, Math.max(dot, 0));
    const isSigned = await isSignedByAny({
        functionName: "verifySignedValue",
        purpose: "value",
        text: value,
        signature: text.slice(dot + 1),
        secret,
        oldSecrets,
        context,
    });

    // Half of a surrogate pair has the same bytes as U+FFFD, so the signature of
    // a value with U+FFFD would pass for it.
    const isWhole = !/\p{Surrogate}/u.test(value);

    return isSigned && isWhole && dot !== -1 ? value : undefined;
}
