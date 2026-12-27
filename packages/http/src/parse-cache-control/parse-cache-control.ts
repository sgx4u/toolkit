import { cacheDirectives } from "../data/cache-directives.data.js";
import { splitUnquoted, unquote } from "../utils/header-text.util.js";
import type { CacheControlType } from "./parse-cache-control.type.js";

/** The largest time a cache has to tell apart (RFC 9111). */
const maximumSeconds = 2_147_483_648;

/**
 * Reads the directives of a `Cache-Control` header as typed fields.
 *
 * Only the directives that are there are set. Names ignore case, the first of
 * a repeated one wins, and `private="field"` counts as `private`. A time that
 * is not a whole number of seconds is left out, a huge one is capped at
 * 2147483648, and `max-stale` with no time is `Infinity`. Unknown directives
 * are left out. Nothing throws.
 *
 * @example
 * parseCacheControl("public, max-age=60, s-maxage=600") // { isPublic: true, maxAge: 60, sharedMaxAge: 600 }
 * parseCacheControl("") // {}
 * @see {@link formatCacheControl} Writes one.
 * @see {@link isFreshRequest} Tells whether a client copy is current.
 * @see {@link getCacheLifetime} Tells how long a response may be reused.
 */
export function parseCacheControl(header: string): CacheControlType {
    const directives = new Map<string, boolean | number>();
    for (const part of splitUnquoted(header, ",")) {
        const equals = part.indexOf("=");
        const name = equals === -1 ? part : part.slice(0, equals);
        const field = cacheDirectives.get(name.trim().toLowerCase());
        if (field === undefined || directives.has(field)) continue;

        const text =
            equals === -1 ? "" : unquote(part.slice(equals + 1).trim());
        const value = readDirective(field, text, equals !== -1);
        if (value !== undefined) directives.set(field, value);
    }

    return Object.fromEntries(directives) as CacheControlType;
}

/** The value of one directive: `true` for a flag, seconds for a time. */
function readDirective(
    field: string,
    text: string,
    hasValue: boolean,
): boolean | number | undefined {
    if (field.startsWith("is")) return true;
    if (field === "maxStale" && !hasValue) return Number.POSITIVE_INFINITY;

    return /^\d+$/.test(text)
        ? Math.min(Number(text), maximumSeconds)
        : undefined;
}
