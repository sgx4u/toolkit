import { encodeBase64Url } from "@sgx4u/string";
import { getTimeInMilliseconds } from "../utils/argument.util.js";
import { createSignature } from "../utils/signature.util.js";
import type { CreateSignedTokenArgumentsType } from "./create-signed-token.type.js";

/**
 * Creates a token that carries JSON data, expires, and cannot be changed, for
 * a link in an email or a short session.
 *
 * The token is the data and its expiry as URL-safe Base64, a dot and an
 * HMAC-SHA-256 signature. It is a format of its own, not a JWT, which
 * {@link signJwt} writes. The data is not hidden. A token cannot be taken back
 * before it expires. When one secret signs tokens for several uses, give each
 * use its own `context`, or a password-reset link passes as a session.
 *
 * @throws {RangeError} When the secret is not text or bytes or is shorter than
 * 32 bytes, `context` is not text or bytes, `expiresIn` is not a number above 0,
 * `now` is invalid, or JSON cannot hold `payload`.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await createSignedToken({ payload: { userId: 42 }, secret: "a".repeat(32), expiresIn: 900, now: 0 }) // "eyJleHAiOjkwMDAwMCwiZGF0YSI6eyJ1c2VySWQiOjQyfX0.YtfwD5TLZlix85yQ25vCfdMzcAqRpNl2JQAtfZjhhWs"
 * @see {@link verifySignedToken} Checks a token and reads its data.
 * @see {@link signValue} Signs a text that does not expire.
 */
export async function createSignedToken({
    payload,
    secret,
    expiresIn,
    now,
    context = "",
}: CreateSignedTokenArgumentsType): Promise<string> {
    if (!(Number.isFinite(expiresIn * 1000) && expiresIn > 0)) {
        throw new RangeError(
            `createSignedToken: expiresIn must be a number of seconds above 0, received ${expiresIn}`,
        );
    }

    const expiresAt = Math.floor(
        getTimeInMilliseconds("createSignedToken", now) + expiresIn * 1000,
    );
    const body = encodeBase64Url(writeTokenBody(expiresAt, payload));
    const signature = await createSignature({
        functionName: "createSignedToken",
        purpose: "token",
        text: body,
        secret,
        context,
    });

    return `${body}.${signature}`;
}

/**
 * Writes the expiry and the data as JSON.
 *
 * @throws {RangeError} When JSON cannot hold the data.
 */
function writeTokenBody(expiresAt: number, payload: unknown): string {
    let data: string | undefined;
    try {
        data = JSON.stringify(payload);
    } catch {
        data = undefined;
    }

    if (data === undefined) {
        throw new RangeError(
            "createSignedToken: payload must be a value JSON can hold",
        );
    }

    return `{"exp":${expiresAt},"data":${data}}`;
}
