import { cacheDirectives } from "../data/cache-directives.data.js";
import type { CacheControlType } from "../parse-cache-control/parse-cache-control.type.js";

/**
 * Writes a `Cache-Control` value from typed directives.
 *
 * A flag that is `false` or left out is not written. The order is fixed, so
 * one set of directives always gives one text. `maxStale: Infinity` writes
 * `max-stale` alone. A time that is not a whole number of seconds, 0 or more,
 * gives `undefined`, because a cache would ignore it. Nothing throws and
 * nothing is mutated.
 *
 * @example
 * formatCacheControl({ isPublic: true, maxAge: 31536000, isImmutable: true }) // "public, max-age=31536000, immutable"
 * formatCacheControl({ maxAge: -1 }) // undefined
 * formatCacheControl({}) // ""
 * @see {@link parseCacheControl} Reads one.
 */
export function formatCacheControl(
    directives: CacheControlType,
): string | undefined {
    const parts: string[] = [];
    for (const [name, field] of cacheDirectives) {
        const value = directives[field];
        if (value === undefined || value === false) continue;
        if (value === true) parts.push(name);
        else if (field === "maxStale" && value === Number.POSITIVE_INFINITY) {
            parts.push(name);
        } else if (Number.isSafeInteger(value) && value >= 0) {
            parts.push(`${name}=${value}`);
        } else return undefined;
    }

    return parts.join(", ");
}
