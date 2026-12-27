import { encodeBase64Url } from "@sgx4u/string";
import { getAlgorithmDetails } from "../utils/algorithm.util.js";
import { getTimeInSeconds } from "../utils/argument.util.js";
import { importJwtKey, isJwk } from "../utils/key.util.js";
import { getSubtleCrypto } from "../utils/subtle.util.js";
import type { SignJwtArgumentsType } from "./sign-jwt.type.js";

/**
 * Creates a signed JSON Web Token (JWT, RFC 7519) that expires.
 *
 * Use it for the tokens another service asks for, such as Google, Apple and
 * GitHub, and for an API whose clients expect a JWT. The claims are readable
 * for anyone who has the token: they are signed, not encrypted. `iat` and
 * `exp` are written in seconds. For a service whose clock may be behind, give
 * an `iat` a minute in the past; `exp` still counts from now.
 *
 * @throws {RangeError} When the key does not suit the algorithm, is too weak or
 * is not a private key, `expiresIn` is not a whole number of 1 or more, the
 * payload holds `exp`, or `now` is invalid. No message holds a key.
 * @throws {TypeError} When the payload holds what JSON cannot write, such as a `bigint`.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await signJwt({ payload: { sub: "42" }, key: secret, algorithm: "HS256", expiresIn: 900 }) // "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJz…"
 * await signJwt({ payload: { iss: "123456", iat: Math.floor(Date.now() / 1000) - 60 }, key: process.env.GITHUB_APP_KEY!, algorithm: "RS256", expiresIn: 540 })
 * @see {@link verifyJwt} Checks a token.
 */
export async function signJwt({
    payload,
    key,
    algorithm,
    expiresIn,
    keyId = isJwk(key) ? key.kid : undefined,
    type = "JWT",
    now,
}: SignJwtArgumentsType): Promise<string> {
    const time = getTimeInSeconds("signJwt", now);
    if (!Number.isSafeInteger(expiresIn) || expiresIn < 1) {
        throw new RangeError(
            `signJwt: expiresIn must be a whole number of seconds of 1 or more, received ${expiresIn}`,
        );
    }
    if (payload.exp !== undefined) {
        throw new RangeError(
            "signJwt: payload must not hold exp, which expiresIn sets, received one",
        );
    }

    const { signature } = getAlgorithmDetails(
        "signJwt",
        "algorithm",
        algorithm,
    );
    const cryptoKey = await importJwtKey({
        functionName: "signJwt",
        key,
        algorithm,
        usage: "sign",
    });
    const header = { alg: algorithm, typ: type, kid: keyId };
    const claims = {
        ...payload,
        iat: payload.iat ?? time,
        exp: time + expiresIn,
    };
    const text = `${encodeJson(header)}.${encodeJson(claims)}`;
    const bytes = await getSubtleCrypto("signJwt").sign(
        signature,
        cryptoKey,
        new TextEncoder().encode(text),
    );

    return `${text}.${encodeBase64Url(new Uint8Array(bytes))}`;
}

/** Writes a value as JSON in URL-safe Base64. */
function encodeJson(value: unknown): string {
    return encodeBase64Url(JSON.stringify(value));
}
