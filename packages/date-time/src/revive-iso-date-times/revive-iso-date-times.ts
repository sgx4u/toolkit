import { readDateInput } from "../utils/date-input.util.js";
import { parseStrictDateString } from "../utils/date-string.util.js";

/**
 * A `JSON.parse` reviver that turns strict ISO date-times into dates.
 *
 * Only a date-time with an offset is converted, including `Z`. A
 * date-only string, a date-time with no offset, an impossible day, and
 * every other value are returned unchanged. The object key is ignored.
 * The offset in the text places the instant. The reviver reads a strict
 * subset of what `parseIsoDateTime` reads: `YYYY-MM-DDTHH:mm`, with
 * optional seconds and fractional digits, then `Z`,
 * `±HH:mm`, `±HHmm`, or `±HH:mm:ss`. `T` and `Z` may be lowercase. A
 * `±HHmmss` offset, a bracketed zone, and a leap second (`:60`) are
 * returned unchanged as strings. Fractional digits after the third are cut
 * off, because a `Date` holds milliseconds. A year
 * outside 0000 through 9999 needs a sign and six digits, such as
 * `+012345`.
 *
 * @example
 * JSON.parse("\"2026-11-26T03:30:00+05:30\"", reviveIsoDateTimes); // a Date at 2026-11-25T22:00:00.000Z
 * JSON.parse("\"2026-11-26T00:00:00.123Z\"", reviveIsoDateTimes); // a Date at 2026-11-26T00:00:00.123Z
 * JSON.parse("\"2026-11-26\"", reviveIsoDateTimes); // "2026-11-26"
 * JSON.parse("{\"at\":\"2024-02-29T00:00:00Z\",\"name\":\"leap\"}", reviveIsoDateTimes); // { at: a Date at 2024-02-29T00:00:00.000Z, name: "leap" }
 * @see {@link parseIsoDateTime} Parses one ISO date-time and returns `undefined` when the text does not match.
 * @see {@link parseIsoDate} Parses a calendar date as midnight in a zone.
 */
export function reviveIsoDateTimes(_key: string, value: unknown): unknown {
    if (typeof value !== "string") return value;

    // Text without an offset names no instant on its own.
    if (parseStrictDateString(value)?.offsetMinutes === undefined) return value;

    return readDateInput({ value }) ?? value;
}
