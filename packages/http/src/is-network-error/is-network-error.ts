/** Error codes of a connection that failed or broke, in Node and Bun. */
const networkCodes = /* @__PURE__ */ new Set([
    "EADDRNOTAVAIL",
    "EAI_AGAIN",
    "ECONNABORTED",
    "ECONNREFUSED",
    "ECONNRESET",
    "EHOSTDOWN",
    "EHOSTUNREACH",
    "ENETDOWN",
    "ENETUNREACH",
    "ENOTFOUND",
    "EPIPE",
    "ETIMEDOUT",
    "UND_ERR_BODY_TIMEOUT",
    "UND_ERR_CONNECT_TIMEOUT",
    "UND_ERR_HEADERS_TIMEOUT",
    "UND_ERR_SOCKET",
    "ConnectionClosed",
    "ConnectionRefused",
    "FailedToOpenSocket",
]);

/**
 * The whole messages of a `TypeError` that a failed `fetch` throws in Chrome,
 * Firefox, Safari and React Native, and the start of Deno's.
 */
const networkMessages = [
    /^Failed to fetch(?: \([^)]*\))?$/,
    /^NetworkError when attempting to fetch resource\.?$/,
    /^Load failed(?: \([^)]*\))?$/,
    // A connection that broke while the body was read.
    /^network error$/,
    /^Error in input stream$/,
    /^Content-Length header of network response exceeds response Body\.?$/,
    /^The network connection was lost\.$/,
    /^The Internet connection appears to be offline\.$/,
    /^A server with the specified hostname could not be found\.$/,
    /^Could not connect to the server\.$/,
    /^The request timed out\.$/,
    /^Network connection lost\.?$/,
    /^Network request (?:failed|timed out)$/,
    /^error sending request\b/,
    /^error reading a body from connection\b/,
];

/**
 * The detail of a failed request that Deno puts in the `cause` of a
 * `fetch failed`, which has no code.
 */
const denoDetails = [
    /^error sending request\b/,
    /\(os error -?\d+\)$/,
    /^(?:stream|connection) error received: /,
    /^peer closed connection without sending TLS close_notify\b/,
];

/**
 * Tells whether a thrown value is a failed connection of `fetch`, which a
 * caller may retry.
 *
 * It knows the errors of Node, Deno, Bun, Chrome, Firefox, Safari, Cloudflare
 * Workers and React Native: a name that does not resolve, a refused or broken
 * connection, being offline and, in React Native, a request that timed out.
 * Safari's messages are matched in English. An abort, a timeout of
 * `AbortSignal.timeout`, a bad URL and an HTTP error status give `false`, and
 * so does a bad certificate in Node, Bun and Deno, which name the reason. A
 * browser gives the same error for a bad certificate or a CORS refusal as for
 * a lost connection, so those give `true` there. Any error with a network
 * code, such as `ECONNRESET` of Node's other network calls, is one too.
 * Nothing throws.
 *
 * @example
 * isNetworkError(new TypeError("Failed to fetch")) // true
 * isNetworkError(new TypeError("fetch failed", { cause: { code: "ECONNREFUSED" } })) // true
 * isNetworkError(new TypeError("x is not a function")) // false
 * @see {@link isRetryableStatus} Answers for a status.
 * @see {@link isIdempotentMethod} Tells whether a request may be repeated.
 */
export function isNetworkError(error: unknown): boolean {
    if (typeof error !== "object" || error === null) return false;
    const { name, message, cause } = error as Partial<Error>;
    if (hasNetworkCode(error)) return true;
    // Cloudflare Workers throws a plain `Error` for a lost connection.
    if (name === "Error") return message === "Network connection lost.";
    if (name !== "TypeError" || typeof message !== "string") return false;

    // Node names the reason in `cause` by a code and Deno by a message; a bad
    // URL or port gives neither.
    if (message === "fetch failed" || message === "terminated") {
        return cause === undefined
            ? message === "fetch failed"
            : hasNetworkCode(cause) || isDenoDetail(cause);
    }

    return matches(networkMessages, message);
}

/** Whether a `cause` is Deno's detail of a failed connection. */
function isDenoDetail(cause: unknown): boolean {
    const message = (cause as Partial<Error> | null)?.message;

    return typeof message === "string" && matches(denoDetails, message);
}

/** Whether a message is one of a list, and names no bad certificate. */
function matches(patterns: RegExp[], message: string): boolean {
    // Deno names a bad certificate in the message of a failed request.
    if (message.includes("invalid peer certificate")) return false;

    return patterns.some((pattern) => pattern.test(message));
}

/** Whether a value, or an error gathered in it, has a network error code. */
function hasNetworkCode(value: unknown): boolean {
    if (typeof value !== "object" || value === null) return false;
    const { code, errors } = value as { code?: unknown; errors?: unknown };
    if (typeof code === "string" && networkCodes.has(code)) return true;

    return (
        Array.isArray(errors) &&
        errors.some((inner) =>
            networkCodes.has((inner as { code?: string } | null)?.code ?? ""),
        )
    );
}
