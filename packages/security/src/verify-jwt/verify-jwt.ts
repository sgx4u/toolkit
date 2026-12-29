import { decodeBase64UrlToBytes } from "@sgx4u/string";
import { decodeJwt } from "../decode-jwt/decode-jwt.js";
import type {
    JwksType,
    JwtHeaderType,
    JwtKeyType,
    JwtPayloadType,
} from "../types/jwt.type.js";
import { getAlgorithmDetails } from "../utils/algorithm.util.js";
import { getTimeInSeconds } from "../utils/argument.util.js";
import { importJwtKey } from "../utils/key.util.js";
import { selectJwk } from "../utils/select-jwk.util.js";
import { getSubtleCrypto } from "../utils/subtle.util.js";
import type { CryptoKeyType } from "../utils/subtle.util.js";
import type {
    JwtFailureReasonType,
    VerifyJwtArgumentsType,
    VerifyJwtResultType,
} from "./verify-jwt.type.js";

/** What the claims are checked against. */
type ClaimChecksType = Pick<
    VerifyJwtArgumentsType,
    "issuer" | "audience" | "allowMissingExpiry"
> & { time: number; clockTolerance: number };

/**
 * Checks a JSON Web Token (JWT, RFC 7519) and gives its claims.
 *
 * The signature is checked with one of the `algorithms` you accept, never with
 * one only the token names, and then the claims: `exp`, which must be there,
 * `nbf`, `iss` and `aud`. A token with `aud` is refused when no `audience` is
 * given, as RFC 7519 asks, because it may have been made for another service of
 * the same issuer. A token is expired from the exact second of its
 * `exp`. A token for another service, or one that needs an extension this
 * function does not know (`crit`), is refused.
 *
 * A bad token gives a `reason`; answer each of them with the same 401. A
 * mistake in your own arguments throws, and so does a key function that fails,
 * such as one that cannot reach the issuer: that says nothing about the token,
 * so answer it with a 5xx.
 *
 * A valid token stays valid until it expires, also after a sign-out. Keep
 * `exp` short, or look the token up where that matters.
 *
 * @throws {RangeError} When `algorithms` is empty, mixes `HS*` with others or
 * holds an unknown one, the key suits none of them or is too weak,
 * `clockTolerance` or `now` is invalid, or `issuer`, `audience` or `type` is
 * present but `undefined` or empty, as a missing environment variable is. No
 * message holds a key.
 * @throws {Error} When `crypto.subtle` is missing. An error of a key function is passed on.
 *
 * @decision A token with `aud` is refused when no `audience` is given: it may have been made for another service of the same issuer.
 * @example
 * await verifyJwt({ token, key: secret, algorithms: ["HS256"] }) // { isValid: true, header: { alg: "HS256", typ: "JWT" }, payload: { sub: "42", iat: 1767225600, exp: 1767226500 } }
 * const key = createJwksKeyResolver({ url: "https://id.example.com/jwks" }) // once, not once a request
 * await verifyJwt({ token, key, algorithms: ["RS256"], issuer: "https://id.example.com", audience: "my-api" }) // { isValid: false, reason: "wrongAudience" }
 * @see {@link createJwksKeyResolver} Finds the key at the issuer's address.
 * @see {@link signJwt} Creates a token.
 */
export async function verifyJwt(
    settings: VerifyJwtArgumentsType,
): Promise<VerifyJwtResultType> {
    const { token, key, algorithms, type, clockTolerance = 0, now } = settings;
    const time = getTimeInSeconds("verifyJwt", now);
    assertSettings(settings, clockTolerance);

    const decoded = decodeJwt(token);
    if (decoded === undefined || !isHeader(decoded.header)) {
        return fail("malformed");
    }

    const { header, payload } = decoded;
    if (!hasClaimTypes(payload)) return fail("malformed");
    if (!(algorithms as readonly string[]).includes(header.alg)) {
        return fail("wrongAlgorithm");
    }
    // Every extension in `crit` must be understood, and none is.
    if (header["crit"] !== undefined) return fail("malformed");
    if (type !== undefined && readType(header.typ) !== readType(type)) {
        return fail("wrongType");
    }

    const found = await findKey(key, header);
    if (found === undefined) return fail("unknownKey");
    const cryptoKey = await importKeyFor(found, header.alg, algorithms);
    if (cryptoKey === undefined) return fail("unknownKey");

    const signatureStart = token.lastIndexOf(".");
    const signature = decodeBase64UrlToBytes(token.slice(signatureStart + 1));
    const isGenuine =
        signature !== undefined &&
        (await getSubtleCrypto("verifyJwt").verify(
            getAlgorithmDetails("verifyJwt", "algorithms", header.alg)
                .signature,
            cryptoKey,
            signature,
            new TextEncoder().encode(token.slice(0, signatureStart)),
        ));
    if (!isGenuine) return fail("badSignature");

    const reason = checkClaims(payload, { ...settings, time, clockTolerance });

    return reason === undefined
        ? { isValid: true, header, payload }
        : fail(reason);
}

/**
 * Refuses settings that would let a check pass without being made.
 *
 * @throws {RangeError} When a setting is not usable.
 */
function assertSettings(
    settings: VerifyJwtArgumentsType,
    clockTolerance: number,
): void {
    const { algorithms } = settings;
    const secretCount = algorithms.filter(
        (algorithm) =>
            getAlgorithmDetails("verifyJwt", "algorithms", algorithm)
                .keyType === "oct",
    ).length;
    if (
        algorithms.length === 0 ||
        (secretCount > 0 && secretCount < algorithms.length)
    ) {
        throw new RangeError(
            `verifyJwt: algorithms must be one or more, all of HS* or none of them, received ${algorithms.join(", ") || "none"}`,
        );
    }
    if (!Number.isFinite(clockTolerance) || clockTolerance < 0) {
        throw new RangeError(
            `verifyJwt: clockTolerance must be a number of seconds of 0 or more, received ${clockTolerance}`,
        );
    }

    for (const name of ["issuer", "audience", "type"] as const) {
        if (!(name in settings)) continue;
        const values = toList(settings[name]);
        if (
            values.length > 0 &&
            values.every((value) => typeof value === "string" && value !== "")
        ) {
            continue;
        }

        throw new RangeError(
            `verifyJwt: ${name} must be a text that is not empty, or left out, received ${JSON.stringify(settings[name])}`,
        );
    }
}

/** Tells whether the header names an algorithm, and its key and type as text. */
function isHeader(header: Record<string, unknown>): header is JwtHeaderType {
    return (
        typeof header["alg"] === "string" &&
        isTextOrMissing(header["kid"]) &&
        isTextOrMissing(header["typ"])
    );
}

/** Makes the result for a token that must not be trusted. */
function fail(reason: JwtFailureReasonType): VerifyJwtResultType {
    return { isValid: false, reason };
}

/** Gives one value, or a list of them, as a list. */
function toList<Value>(value: Value | readonly Value[]): readonly Value[] {
    return Array.isArray(value) ? value : [value as Value];
}

/** Tells whether the registered claims have the type RFC 7519 gives them. */
function hasClaimTypes(
    payload: Record<string, unknown>,
): payload is JwtPayloadType {
    const { aud } = payload;

    return (
        ["iss", "sub", "jti"].every((name) => isTextOrMissing(payload[name])) &&
        ["exp", "nbf", "iat"].every(
            (name) =>
                payload[name] === undefined || Number.isFinite(payload[name]),
        ) &&
        (Array.isArray(aud)
            ? aud.every((item) => typeof item === "string")
            : isTextOrMissing(aud))
    );
}

/** Tells whether a value is text or was left out. */
function isTextOrMissing(value: unknown): boolean {
    return value === undefined || typeof value === "string";
}

/** Writes the type of a token in the form two types are compared in. */
function readType(type: string | undefined): string | undefined {
    return type?.toLowerCase().replace(/^application\//, "");
}

/** Finds the key of a token: the one given, one of a set, or what a function gives. */
async function findKey(
    key: VerifyJwtArgumentsType["key"],
    header: JwtHeaderType,
): Promise<JwtKeyType | undefined> {
    if (typeof key === "function") return key(header);
    if (isKeySet(key)) {
        return selectJwk(
            key.keys,
            header,
            getAlgorithmDetails("verifyJwt", "algorithms", header.alg),
        );
    }

    return key ?? assertKey(key);
}

/** Tells whether a key is a set of JSON Web Keys. */
function isKeySet(key: JwtKeyType | JwksType): key is JwksType {
    return (
        typeof key === "object" &&
        key !== null &&
        Array.isArray((key as JwksType).keys)
    );
}

/**
 * Refuses a key that was not given, such as an environment variable that is
 * not set, which must not look like a token of an unknown key.
 *
 * @throws {RangeError} Always.
 */
function assertKey(key: unknown): never {
    throw new RangeError(
        `verifyJwt: key must be a key, a set of keys or a function, received ${String(key)}`,
    );
}

/**
 * Makes the key usable for the algorithm of a token.
 *
 * @returns The key, or `undefined` when it is for another of the accepted algorithms, since the token chose this one.
 * @throws {RangeError} When the key suits none of the accepted algorithms.
 */
async function importKeyFor(
    key: JwtKeyType,
    algorithm: string,
    algorithms: readonly string[],
): Promise<CryptoKeyType | undefined> {
    const load = (name: string): Promise<CryptoKeyType> =>
        importJwtKey({
            functionName: "verifyJwt",
            key,
            algorithm: name,
            usage: "verify",
        });
    try {
        return await load(algorithm);
    } catch (error) {
        for (const other of algorithms) {
            const isUsable = await load(other).then(
                () => true,
                () => false,
            );
            if (isUsable) return undefined;
        }

        throw error;
    }
}

/** Finds the first claim that refuses the token. */
function checkClaims(
    { exp, nbf, iss, aud }: JwtPayloadType,
    {
        issuer,
        audience,
        allowMissingExpiry = false,
        time,
        clockTolerance,
    }: ClaimChecksType,
): JwtFailureReasonType | undefined {
    if (exp === undefined && !allowMissingExpiry) return "missingExpiry";
    if (exp !== undefined && time >= exp + clockTolerance) return "expired";
    if (nbf !== undefined && time < nbf - clockTolerance) return "notYetValid";
    if (
        issuer !== undefined &&
        (iss === undefined || !toList(issuer).includes(iss))
    ) {
        return "wrongIssuer";
    }
    if (audience === undefined) {
        return aud === undefined ? undefined : "wrongAudience";
    }

    return aud !== undefined &&
        toList(aud).some((name) => toList(audience).includes(name))
        ? undefined
        : "wrongAudience";
}
