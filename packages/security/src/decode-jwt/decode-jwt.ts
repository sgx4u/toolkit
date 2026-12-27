import { decodeBase64Url } from "@sgx4u/string";
import type { DecodedJwtType } from "./decode-jwt.type.js";

/**
 * Reads the header and the claims of a JSON Web Token without verifying it.
 *
 * Anyone can write such a token, so never decide who someone is or what they
 * may do from this result; use `verifyJwt` for that. It is for reading a token
 * your own code has just received from the issuer, and for debugging. It gives
 * `undefined` for text that is not three dot-separated URL-safe Base64 parts
 * with a JSON object in the first two, so also for an encrypted token.
 *
 * @example
 * decodeJwt("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiJ9.c2ln") // { header: { alg: "HS256" }, payload: { sub: "42" } }
 * decodeJwt("not a token") // undefined
 * @see {@link verifyJwt} Checks a token before its claims are trusted.
 */
export function decodeJwt(token: string): DecodedJwtType | undefined {
    if (typeof token !== "string") return undefined;
    const parts = token.split(".");
    if (parts.length !== 3) return undefined;
    if (!parts.every((part) => /^[A-Za-z0-9_-]*$/.test(part))) return undefined;

    const header = readObject(parts[0]!);
    const payload = readObject(parts[1]!);

    return header && payload ? { header, payload } : undefined;
}

/** Reads one part as a JSON object, or gives `undefined`. */
function readObject(part: string): Record<string, unknown> | undefined {
    try {
        const value: unknown = JSON.parse(decodeBase64Url(part) ?? "");
        return typeof value === "object" &&
            value !== null &&
            !Array.isArray(value)
            ? (value as Record<string, unknown>)
            : undefined;
    } catch {
        return undefined;
    }
}
