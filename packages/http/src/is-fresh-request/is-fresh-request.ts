import { formatHttpDate, parseHttpDate } from "@sgx4u/date-time";
import { parseCacheControl } from "../parse-cache-control/parse-cache-control.js";
import { createHeaderReader } from "../utils/header-source.util.js";
import type { IsFreshRequestArgumentsType } from "./is-fresh-request.type.js";

/**
 * Tells whether the client's copy is current, so a `GET` or `HEAD` can be
 * answered with 304 and no body.
 *
 * `If-None-Match` is read first: `*`, or a listed tag equal to `etag`, ignoring
 * `W/`. With that header, `If-Modified-Since` is not looked at. Without it,
 * the copy is current when `lastModified` is not after the date, to the second.
 * `Cache-Control: no-cache` in the request, no condition, or nothing to
 * compare with gives `false`. Call it only for `GET` and `HEAD`, and only when
 * the answer would be a 200. Nothing throws and nothing is mutated.
 *
 * @example
 * isFreshRequest({ headers: { "if-none-match": 'W/"v1", "v2"' }, etag: '"v1"' }) // true
 * isFreshRequest({ headers: { "if-modified-since": "Thu, 26 Nov 2026 22:00:00 GMT" }, lastModified: new Date("2026-11-26T22:00:00.500Z") }) // true
 * isFreshRequest({ headers: {}, etag: '"v1"' }) // false
 * @see {@link parseCacheControl} Reads the directives of a request.
 * @see {@link getCacheLifetime} Tells how long a response may be reused.
 */
export function isFreshRequest({
    headers,
    etag,
    lastModified,
}: IsFreshRequestArgumentsType): boolean {
    const read = createHeaderReader(headers);
    if (parseCacheControl(read("cache-control") ?? "").isNoCache) return false;

    const noneMatch = read("if-none-match");
    if (noneMatch !== undefined) return matchesTag(noneMatch, etag);

    const since = parseHttpDate(read("if-modified-since") ?? "");
    if (since === undefined || lastModified === undefined) return false;
    // An HTTP date has no milliseconds.
    const changed = parseHttpDate(formatHttpDate(lastModified) ?? "");

    return changed !== undefined && changed.getTime() <= since.getTime();
}

/** Whether an `If-None-Match` value names the tag, comparing weakly. */
function matchesTag(noneMatch: string, etag: string | undefined): boolean {
    if (noneMatch.trim() === "*") return true;
    if (etag === undefined) return false;
    const wanted = etag.replace(/^W\//, "");

    // A tag is quoted and may hold a comma.
    return noneMatch.match(/"[^"]*"/g)?.includes(wanted) === true;
}
