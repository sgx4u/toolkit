import { createFetchClient } from "@sgx4u/http";
import type { JwkType } from "../types/jwt.type.js";
import { getAlgorithmDetails } from "../utils/algorithm.util.js";
import { isJwk } from "../utils/key.util.js";
import { selectJwk } from "../utils/select-jwk.util.js";
import type { JwtKeyResolverType } from "../verify-jwt/verify-jwt.type.js";
import type { CreateJwksKeyResolverArgumentsType } from "./create-jwks-key-resolver.type.js";

const maximumSize = 1024 * 1024;

/** How long a failed request is not repeated, at most. */
const maximumFailureWait = 5000;

/**
 * Creates the `key` of `verifyJwt` for an issuer that publishes its keys, such
 * as Auth0, Clerk, Google, Microsoft Entra or Keycloak.
 *
 * Create it once, not once a request: it keeps the keys for `maximumAge` and
 * shares one request among the calls that wait for it. A token that names an
 * unknown key asks the issuer again once `cooldown` has passed since the last
 * request, so a new key works soon after the issuer adds it. A shared secret in
 * the answer is never used.
 *
 * When the keys cannot be fetched or read, the resolver rejects, and
 * `verifyJwt` with it. The next request is sent after 5 seconds, or after
 * `cooldown` when that is shorter; until then the same error rejects. It does
 * not fall back to keys older than `maximumAge`, which the issuer may have
 * withdrawn. A redirect is not followed, and rejects like any failed request.
 *
 * @returns A function that takes the header of a token and gives its key, or `undefined` when the issuer has none.
 * @throws {RangeError} When `maximumAge` or `cooldown` is not a number of 0 or more, or `timeout` is not one of 1 or more, or when `url` is an `http:` address that is not on localhost. Another `url` that cannot be used rejects the first call.
 * @decision Plain `http:` is refused except on localhost, and a redirect is not followed: whoever can change the answer on its way could put in a key of their own and sign tokens with it.
 * @example
 * const key = createJwksKeyResolver({ url: "https://id.example.com/.well-known/jwks.json" })
 * await verifyJwt({ token, key, algorithms: ["RS256"], issuer: "https://id.example.com", audience: "my-api" }) // { isValid: true, … }
 * @see {@link verifyJwt} Checks a token with the key.
 */
export function createJwksKeyResolver({
    url,
    maximumAge = 600_000,
    cooldown = 30_000,
    timeout = 5000,
    fetch,
}: CreateJwksKeyResolverArgumentsType): JwtKeyResolverType {
    assertSecureUrl(url);
    assertDuration("maximumAge", maximumAge);
    assertDuration("cooldown", cooldown);
    assertDuration("timeout", timeout, 1);
    const request = createFetchClient({
        timeout,
        maximumSize,
        maximumAttempts: 2,
        // A sign-in must not wait as long as a busy issuer asks for.
        maximumRetryAfter: timeout,
        // Cloudflare Workers does not take "error" at every compatibility date.
        init: { redirect: "manual" },
        ...(fetch === undefined ? {} : { fetch }),
    });
    let keys: readonly JwkType[] = [];
    let fetchedAt = -Infinity;
    let failure: { error: unknown; at: number } | undefined;
    let pending: Promise<void> | undefined;

    /** Fetches the keys, or waits for the request that is already on its way. */
    const refresh = async (): Promise<void> => {
        const failureWait = Math.min(cooldown, maximumFailureWait);
        if (failure !== undefined && Date.now() - failure.at < failureWait) {
            throw failure.error;
        }

        pending ??= request({ path: url, parse: readKeySet })
            .then(
                (fetched) => {
                    keys = fetched;
                    fetchedAt = Date.now();
                    failure = undefined;
                },
                (error: unknown) => {
                    failure = { error, at: Date.now() };
                    throw error;
                },
            )
            .finally(() => {
                pending = undefined;
            });

        return pending;
    };

    return async (header) => {
        const details = getAlgorithmDetails(
            "createJwksKeyResolver",
            "the algorithm of the header",
            header.alg,
        );
        if (details.keyType === "oct") return undefined;
        const find = (): JwkType | undefined =>
            selectJwk(keys, header, details);

        if (Date.now() - fetchedAt >= maximumAge) {
            await refresh();

            return find();
        }

        const found = find();
        if (found !== undefined) return found;
        if (Date.now() - fetchedAt < cooldown) return undefined;
        await refresh();

        return find();
    };
}

/**
 * Refuses an address whose answer others on the network could change.
 *
 * @throws {RangeError} When it is an `http:` address that is not on localhost.
 */
function assertSecureUrl(url: string): void {
    if (!URL.canParse(url)) return;
    const { protocol, hostname, origin } = new URL(url);
    if (protocol !== "http:") return;
    if (/^(?:(?:.+\.)?localhost|127(?:\.\d+){3}|\[::1\])$/.test(hostname))
        return;

    throw new RangeError(
        `createJwksKeyResolver: url must be an https address, or http on localhost, received ${origin}`,
    );
}

/**
 * Refuses a duration that would never end or never start.
 *
 * @throws {RangeError} When it is not a number of `minimum` or more.
 */
function assertDuration(name: string, value: number, minimum = 0): void {
    if (Number.isFinite(value) && value >= minimum) return;

    throw new RangeError(
        `createJwksKeyResolver: ${name} must be a number of milliseconds of ${minimum} or more, received ${value}`,
    );
}

/**
 * Reads the keys of an issuer's answer. An entry that is no key is left out.
 *
 * @throws {Error} When the answer is not a set of keys.
 */
function readKeySet(value: unknown): JwkType[] {
    const keys = (value as { keys?: unknown } | null | undefined)?.keys;
    if (Array.isArray(keys)) return keys.filter(isJwk);

    throw new Error(
        "createJwksKeyResolver: the issuer's answer must be an object with a list in keys",
    );
}
