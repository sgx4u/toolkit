import { readUrl } from "../utils/url-text.util.js";
import type { IsExternalUrlArgumentsType } from "./is-external-url.type.js";

/**
 * Reports whether a link leaves your own site.
 *
 * Use it to mark outgoing links. The link is read as a browser on a page of
 * `origin` reads it, so `//host` and `/\host` name another site and a path
 * stays on yours. `localhost:3000/a` without `//` is the scheme `localhost`
 * there, so it is external. Origins are compared by scheme, host and port, so a
 * subdomain and `http` for an `https` site are external. `mailto:`, `tel:`
 * and every other URL without an origin of its own is external. Text the
 * platform cannot read as a URL gives `false`. To check a redirect target,
 * use `isSafeRedirectUrl` of `@sgx4u/validate`, which is stricter.
 *
 * @throws {RangeError} When `origin` or one of `allowedOrigins` is not a URL
 * with a host.
 * @example
 * isExternalUrl({ url: "/pricing", origin: "https://example.com" }) // false
 * isExternalUrl({ url: "//evil.com", origin: "https://example.com" }) // true
 * isExternalUrl({ url: "https://docs.example.com", origin: "https://example.com" }) // true
 * @see {@link matchesUrlPattern} Checks a URL against an allowlist with wildcards.
 * @see {@link getRegistrableDomain} Finds the site a host belongs to.
 */
export function isExternalUrl(
    isExternalUrlArguments: IsExternalUrlArgumentsType,
): boolean {
    const { url, origin, allowedOrigins = [] } = isExternalUrlArguments;
    const own = readOrigin({ text: origin, name: "origin" });
    const allowed = allowedOrigins.map((text) =>
        readOrigin({ text, name: "allowedOrigins" }),
    );

    const target = readUrl(url, own);

    return (
        target !== undefined &&
        target.origin !== own &&
        !allowed.includes(target.origin)
    );
}

/** The origin of one of the caller's own URLs. */
function readOrigin({ text, name }: { text: string; name: string }): string {
    const origin = readUrl(text)?.origin;
    if (origin === undefined || origin === "null") {
        throw new RangeError(
            `isExternalUrl: ${name} must be a URL with a host, received ${text}`,
        );
    }

    return origin;
}
