import { createHeaderReader } from "../utils/header-source.util.js";
import { isListedOrigin } from "../utils/origin.util.js";
import type { IsCrossSiteRequestArgumentsType } from "./is-cross-site-request.type.js";

/** Methods that must not change anything, so another site may use them. */
const safeMethods = /* @__PURE__ */ new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Reports whether a browser sent a request that changes data from another
 * site, so the server can refuse it with a 403.
 *
 * It protects an app that signs people in with a cookie from cross-site
 * request forgery, with no token in the forms. Call it before every handler
 * that is not a `GET`. It reads `Sec-Fetch-Site`, which every current browser
 * sends on HTTPS and a page cannot change, and for an older browser compares
 * `Origin` with `Host`. A request of another subdomain counts as cross-site.
 * An origin in `allowedOrigins` does not.
 *
 * `GET`, `HEAD` and `OPTIONS` give `false`, so a handler of those must not
 * change data. A request without both headers gives `false`, because it does
 * not come from a browser, and only a browser adds someone's cookies by
 * itself. Behind a proxy that changes `Host`, list your own origin. Nothing
 * throws.
 *
 * @example
 * isCrossSiteRequest({ method: "POST", headers: { "sec-fetch-site": "cross-site", origin: "https://evil.example" } }) // true
 * isCrossSiteRequest({ method: "POST", headers: { "sec-fetch-site": "same-origin" } }) // false
 * isCrossSiteRequest({ method: "POST", headers: { origin: "https://app.example.com", host: "app.example.com" } }) // false
 * @see {@link getCorsHeaders} Lets the scripts of another origin read an answer.
 * @see {@link getSecurityHeaders} Returns the headers that protect a page.
 */
export function isCrossSiteRequest({
    method,
    headers,
    allowedOrigins = [],
}: IsCrossSiteRequestArgumentsType): boolean {
    if (safeMethods.has(method.toUpperCase())) return false;

    const readHeader = createHeaderReader(headers);
    const site = readHeader("sec-fetch-site")?.trim().toLowerCase();
    const origin = readHeader("origin")?.trim().toLowerCase();
    if (site === "same-origin" || site === "none") return false;
    if (origin === undefined) return site !== undefined;

    if (isListedOrigin(origin, allowedOrigins)) return false;
    if (site !== undefined) return true;

    // Node's HTTP/2 server puts the host in `:authority`, a name that a
    // `Headers` object refuses to read.
    const host =
        readHeader("host") ??
        (typeof headers.get === "function"
            ? undefined
            : readHeader(":authority"));

    return origin.replace(/^https?:\/\//, "") !== host?.trim().toLowerCase();
}
