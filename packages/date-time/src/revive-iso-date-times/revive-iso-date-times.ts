import { isRealDate } from "../utils/date-input.util.js";
import { parseStrictDateString } from "../utils/date-string.util.js";
import { utcEpochMilliseconds } from "../utils/gregorian.util.js";

/**
 * A `JSON.parse` reviver that turns strict ISO date-times into dates.
 *
 * Only a date-time with an offset is converted. A date-only string and
 * every other value are returned unchanged.
 *
 * @param _key - The object key `JSON.parse` is visiting. It is not used.
 * @example
 * JSON.parse("\"2026-11-26T03:30:00+05:30\"", reviveIsoDateTimes); // a Date at 2026-11-25T22:00:00.000Z
 */
export function reviveIsoDateTimes(_key: string, value: unknown): unknown {
    if (typeof value !== "string") return value;

    const parsed = parseStrictDateString(value);
    if (parsed?.offsetMinutes === undefined || !isRealDate(value)) return value;

    const utc = utcEpochMilliseconds({
        year: parsed.year,
        monthIndex: parsed.month - 1,
        day: parsed.day,
        hour: parsed.hour,
        minute: parsed.minute,
        second: parsed.second,
        millisecond: parsed.millisecond,
    });
    return new Date(utc - parsed.offsetMinutes * 60_000);
}
