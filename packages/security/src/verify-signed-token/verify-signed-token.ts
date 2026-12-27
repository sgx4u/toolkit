import { decodeBase64Url } from "@sgx4u/string";
import { getTimeInMilliseconds } from "../utils/argument.util.js";
import { isSignedByAny } from "../utils/signature.util.js";
import type {
    VerifySignedTokenArgumentsType,
    VerifySignedTokenResultType,
} from "./verify-signed-token.type.js";

/**
 * Checks a signed token and gives its data.
 *
 * The signature is checked before the data is read. A token signed with another
 * `context` gives `"badSignature"`. A token is expired from the exact moment of
 * its expiry.
 *
 * @throws {RangeError} When a secret is not text or bytes or is shorter than 32
 * bytes, `context` is not text or bytes, or `now` is invalid.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * const token = await createSignedToken({ payload: { userId: 42 }, secret: "a".repeat(32), expiresIn: 900, now: 0 })
 * await verifySignedToken({ token, secret: "a".repeat(32), now: 1000 }) // { isValid: true, payload: { userId: 42 } }
 * await verifySignedToken({ token, secret: "a".repeat(32), now: 900_000 }) // { isValid: false, reason: "expired" }
 * @see {@link createSignedToken} Creates a token.
 */
export async function verifySignedToken({
    token,
    secret,
    oldSecrets = [],
    now,
    context = "",
}: VerifySignedTokenArgumentsType): Promise<VerifySignedTokenResultType> {
    const time = getTimeInMilliseconds("verifySignedToken", now);
    // A request may hold no token, or something else in its place.
    const parts = typeof token === "string" ? token.split(".") : [];
    const [body = "", signature = ""] = parts;
    const isSigned = await isSignedByAny({
        functionName: "verifySignedToken",
        purpose: "token",
        text: body,
        signature,
        secret,
        oldSecrets,
        context,
    });

    if (parts.length !== 2) return { isValid: false, reason: "malformed" };
    if (!isSigned) return { isValid: false, reason: "badSignature" };

    // Only createSignedToken, with a secret, writes a body that gets here.
    const { exp, data } = JSON.parse(decodeBase64Url(body)!) as {
        exp: number;
        data: unknown;
    };
    if (time >= exp) return { isValid: false, reason: "expired" };

    return { isValid: true, payload: data };
}
