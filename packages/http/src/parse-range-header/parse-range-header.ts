import { formatHttpDate, parseHttpDate } from "@sgx4u/date-time";
import type {
    ByteRangeType,
    ParseRangeHeaderArgumentsType,
} from "./parse-range-header.type.js";

/**
 * Returns the byte ranges a `Range` header asks for in a body of a known size.
 *
 * `undefined` means send the whole body with 200: no header, another unit, a
 * malformed range, a `size` that is not a whole number of 0 or more, or an
 * `ifRange` that does not name the current body. `[]` means no range can be
 * served, which is a 416 answer. Ends are included and
 * cut to the body. Ranges are sorted by `start`, and ranges that overlap or
 * touch are joined, so many copies of one range do not send the body many
 * times. Nothing throws.
 * Unlike `range-parser`, overlapping ranges are always joined.
 *
 * A client that resumes a download sends `If-Range`, so that bytes of a
 * changed body are not added to its old copy. Pass it as `ifRange`, with the
 * `etag` or `lastModified` you send with the body. A tag must equal `etag`
 * exactly, and a weak `W/` tag never matches. A date must be the same second
 * as `lastModified`; a later date does not match. An `ifRange` that cannot be
 * read, or has nothing to be compared with, gives `undefined`. Without
 * `ifRange`, `etag` and `lastModified` are not looked at.
 *
 * @example
 * parseRangeHeader({ header: "bytes=0-499", size: 1000 }) // [{ start: 0, end: 499 }]
 * parseRangeHeader({ header: "bytes=-200", size: 1000 }) // [{ start: 800, end: 999 }]
 * parseRangeHeader({ header: "bytes=2000-", size: 1000 }) // []
 * parseRangeHeader({ header: null, size: 1000 }) // undefined
 * parseRangeHeader({ header: "bytes=500-", size: 1000, ifRange: '"v1"', etag: '"v1"' }) // [{ start: 500, end: 999 }]
 * parseRangeHeader({ header: "bytes=500-", size: 1000, ifRange: '"v1"', etag: '"v2"' }) // undefined
 * @see {@link isFreshRequest} Answers `If-None-Match` and `If-Modified-Since`.
 */
export function parseRangeHeader({
    header,
    size,
    ifRange,
    etag,
    lastModified,
}: ParseRangeHeaderArgumentsType): ByteRangeType[] | undefined {
    const match = /^\s*bytes\s*=(.*)$/i.exec(header ?? "");
    if (match === null || !Number.isSafeInteger(size) || size < 0) {
        return undefined;
    }
    if (
        ifRange !== undefined &&
        ifRange !== null &&
        !matchesValidator(ifRange.trim(), etag, lastModified)
    ) {
        return undefined;
    }

    const specs = match[1]!.split(",").map((spec) => spec.trim());
    const ranges: ByteRangeType[] = [];
    let count = 0;
    for (const spec of specs) {
        if (spec === "") continue;
        const parts = /^(\d*)-(\d*)$/.exec(spec);
        if (parts === null) return undefined;
        const [, first = "", last = ""] = parts;
        if (first === "" && last === "") return undefined;
        if (first !== "" && last !== "" && Number(first) > Number(last)) {
            return undefined;
        }

        count += 1;
        const start =
            first === "" ? Math.max(0, size - Number(last)) : Number(first);
        const end =
            first === "" || last === ""
                ? size - 1
                : Math.min(Number(last), size - 1);
        if (start <= end) ranges.push({ start, end });
    }

    return count === 0 ? undefined : joinRanges(ranges);
}

/** Whether an `If-Range` value names the current body, comparing strongly. */
function matchesValidator(
    ifRange: string,
    etag: string | undefined,
    lastModified: Date | undefined,
): boolean {
    // A strong tag starts with its quote, so it equals no weak `etag`.
    if (ifRange.startsWith('"')) return ifRange === etag;

    const date = parseHttpDate(ifRange);
    if (date === undefined || lastModified === undefined) return false;

    // An HTTP date has no milliseconds.
    return formatHttpDate(date) === formatHttpDate(lastModified);
}

/** Sorts the ranges and joins those that overlap or touch. */
function joinRanges(ranges: ByteRangeType[]): ByteRangeType[] {
    const joined: ByteRangeType[] = [];
    for (const range of ranges.sort(
        (first, second) => first.start - second.start,
    )) {
        const last = joined.at(-1);
        if (last !== undefined && range.start <= last.end + 1) {
            last.end = Math.max(last.end, range.end);
        } else {
            joined.push(range);
        }
    }

    return joined;
}
