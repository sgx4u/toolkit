import { isToken } from "../utils/header-text.util.js";
import { isListedOrigin } from "../utils/origin.util.js";
import type { GetCorsHeadersArgumentsType } from "./get-cors-headers.type.js";

/**
 * Returns the CORS response headers for a request, as a plain object.
 *
 * With a list of origins, `Vary: Origin` is always set, also for an origin
 * that is not allowed, so a cache does not give one origin's answer to
 * another; add it to a `Vary` you already send. An origin that is not in the
 * list gets no other header. Origins are compared without case and without a
 * last `/`. It gives `undefined` for `"*"` with `allowCredentials`, which
 * browsers refuse, for a method or header name that is not one word, and for a
 * `maximumAge` that is not a whole number of 0 or more. Use the same headers
 * for the preflight (`OPTIONS`) and for the answer. Nothing throws and nothing
 * is mutated.
 *
 * @example
 * getCorsHeaders({ origin: "https://app.example.com", allowedOrigins: ["https://app.example.com"], allowedMethods: ["GET", "PUT"], allowCredentials: true })
 * // { Vary: "Origin", "Access-Control-Allow-Origin": "https://app.example.com", "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Methods": "GET, PUT" }
 * getCorsHeaders({ origin: "https://evil.example", allowedOrigins: ["https://app.example.com"] }) // { Vary: "Origin" }
 * getCorsHeaders({ origin: "https://a.example", allowedOrigins: "*", allowCredentials: true }) // undefined
 * @see {@link isCrossSiteRequest} Refuses a change that another site sends; CORS does not stop it.
 */
export function getCorsHeaders(
    input: GetCorsHeadersArgumentsType,
): Record<string, string> | undefined {
    const { origin, allowedOrigins, allowCredentials = false } = input;
    const isAny = allowedOrigins === "*" || allowedOrigins.includes("*");
    const lists = readLists(input);
    if (lists === undefined || (isAny && allowCredentials)) return undefined;

    const headers: Record<string, string> = isAny ? {} : { Vary: "Origin" };
    const allowed = isAny ? "*" : findOrigin(origin, allowedOrigins);
    if (allowed === undefined) return headers;

    headers["Access-Control-Allow-Origin"] = allowed;
    if (allowCredentials) headers["Access-Control-Allow-Credentials"] = "true";

    return { ...headers, ...lists };
}

/** The headers that list names, or `undefined` when a value cannot be written. */
function readLists({
    allowedMethods = [],
    allowedHeaders = [],
    exposedHeaders = [],
    maximumAge,
}: GetCorsHeadersArgumentsType): Record<string, string> | undefined {
    const lists = [
        ["Access-Control-Allow-Methods", allowedMethods],
        ["Access-Control-Allow-Headers", allowedHeaders],
        ["Access-Control-Expose-Headers", exposedHeaders],
    ] as const;
    const headers: Record<string, string> = {};
    for (const [name, values] of lists) {
        if (!values.every(isToken)) return undefined;
        if (values.length > 0) headers[name] = values.join(", ");
    }

    if (maximumAge !== undefined) {
        if (!Number.isSafeInteger(maximumAge) || maximumAge < 0) {
            return undefined;
        }

        headers["Access-Control-Max-Age"] = String(maximumAge);
    }

    return headers;
}

/** The request origin, when it is one of the allowed ones. */
function findOrigin(
    origin: string | null | undefined,
    allowedOrigins: readonly string[],
): string | undefined {
    // Only visible ASCII is echoed back.
    if (!origin || !/^[!-~]+$/.test(origin)) return undefined;

    return isListedOrigin(origin, allowedOrigins) ? origin : undefined;
}
