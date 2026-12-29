import { parseHttpDate } from "@sgx4u/date-time";
import { parseCacheControl } from "../parse-cache-control/parse-cache-control.js";
import { createHeaderReader } from "../utils/header-source.util.js";
import { splitUnquoted } from "../utils/header-text.util.js";
import type { GetCacheLifetimeArgumentsType } from "./get-cache-lifetime.type.js";

/**
 * Returns how many more milliseconds a response may be reused, from its
 * `Cache-Control`, `Expires`, `Date`, `Age` and `Vary` headers.
 *
 * `undefined` means the response gives no lifetime, so choose your own; none
 * is guessed from `Last-Modified`. `0` means do not reuse it without asking
 * the server again: `no-store`, `no-cache`, `Vary: *`, `private` in a shared
 * cache, or a lifetime that is used up.
 *
 * The lifetime is `s-maxage` in a shared cache, else `max-age`, else `Expires`
 * less `Date`, or less `now` when there is no readable `Date`. The `Age`
 * header is taken off it, and the result is never negative. The time since
 * `Date` is not taken off, so a wrong clock does no harm: count from the
 * moment the response arrived. A `max-age` or `s-maxage` that is not a whole
 * number of seconds, and an `Expires` that is not an HTTP date, such as `0`,
 * give `0`. Of a repeated directive the first counts. An `Age` that is not a
 * whole number is ignored. Nothing throws and nothing is mutated.
 *
 * It reads headers only. Check that the method and status of the response may
 * be cached, key the copy by the headers that `Vary` names, and in a shared
 * cache do not keep the answer to a request with `Authorization` unless the
 * response allows it with `public`, `s-maxage` or `must-revalidate`.
 * `stale-while-revalidate` and `stale-if-error` add nothing here.
 *
 * @example
 * getCacheLifetime({ headers: { "cache-control": "max-age=3600", age: "600" } }) // 3000000
 * getCacheLifetime({ headers: { "cache-control": "max-age=10, s-maxage=60" }, isShared: true }) // 60000
 * getCacheLifetime({
 *     headers: {
 *         date: "Thu, 26 Nov 2026 22:00:00 GMT",
 *         expires: "Thu, 26 Nov 2026 23:00:00 GMT",
 *     },
 * }) // 3600000
 * getCacheLifetime({ headers: { "cache-control": "no-store" } }) // 0
 * getCacheLifetime({ headers: {} }) // undefined
 * @see {@link parseCacheControl} Reads every directive, such as `stale-while-revalidate`.
 * @see {@link getRetryAfter} Reads how long to wait before a retry.
 */
export function getCacheLifetime({
    headers,
    isShared = false,
    now = Date.now(),
}: GetCacheLifetimeArgumentsType): number | undefined {
    const read = createHeaderReader(headers);
    const cacheControl = read("cache-control") ?? "";
    const { isNoStore, isNoCache, isPrivate } = parseCacheControl(cacheControl);
    const variesByAll = read("vary")
        ?.split(",")
        .some((name) => name.trim() === "*");
    if (isNoStore || isNoCache || variesByAll || (isShared && isPrivate)) {
        return 0;
    }

    const lifetime =
        (isShared ? readMaximumAge(cacheControl, "s-maxage") : undefined) ??
        readMaximumAge(cacheControl, "max-age") ??
        readExpiresLifetime(read("expires"), read("date"), now);
    if (lifetime === undefined) return undefined;

    const left = lifetime - readAge(read("age"));

    // Not `Math.max`, which would pass on the `NaN` of a `now` that is `NaN`.
    return left > 0 ? left : 0;
}

/**
 * Reads the first `max-age` or `s-maxage` as milliseconds: `0` when its value
 * cannot be read, `undefined` when the directive is not there.
 */
function readMaximumAge(
    cacheControl: string,
    directive: "max-age" | "s-maxage",
): number | undefined {
    const part = splitUnquoted(cacheControl, ",").find(
        (text) => text.split("=", 1)[0]!.trim().toLowerCase() === directive,
    );
    if (part === undefined) return undefined;
    const { maxAge, sharedMaxAge } = parseCacheControl(part);

    return (maxAge ?? sharedMaxAge ?? 0) * 1000;
}

/** Reads `Expires` as the milliseconds it lies after `Date`. */
function readExpiresLifetime(
    expires: string | undefined,
    date: string | undefined,
    now: number,
): number | undefined {
    if (expires === undefined) return undefined;
    const end = parseHttpDate(expires.trim());
    if (end === undefined) return 0;
    const start = parseHttpDate(date?.trim() ?? "");

    return end.getTime() - (start?.getTime() ?? now);
}

/** Reads the first `Age` value as milliseconds, or `0` when it has none. */
function readAge(value: string | undefined): number {
    const text = value?.split(",", 1)[0]!.trim() ?? "";

    return /^\d+$/.test(text) ? Number(text) * 1000 : 0;
}
