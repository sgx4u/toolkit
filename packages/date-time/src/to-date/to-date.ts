import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { ToDateArgumentsType } from "./to-date.type.js";

/**
 * Returns a new `Date` for `date`.
 *
 * The call takes the date itself or one arguments object; an argument that
 * is an object other than a `Date` is the arguments object. A `Date` or a
 * millisecond timestamp is that instant. A `YYYY-MM-DD` string is midnight
 * at the start of that day in `timeZone`, or in the system zone when the
 * option is omitted. A date-time string with an offset is that instant, and
 * fractional digits after the third are cut off, not rounded. A date-only
 * midnight uses compatible disambiguation: a daylight-saving gap that skips
 * midnight moves forward to the first instant that exists, and a repeated
 * midnight keeps the earlier instant. A day the zone skipped whole, such as
 * `2011-12-30` in `Pacific/Apia`, is not a date there and gives `undefined`.
 * A value that is not a real date, or an unusable `timeZone`, gives
 * `undefined`. The input is never mutated, and the result is always a new
 * object.
 *
 * @decision Fractional digits after the third are cut off and do not make the text invalid, because databases and other languages write six or nine, and `parseIsoDateTime` cuts them too.
 * @example
 * toDate({ date: "2026-11-26", timeZone: "Asia/Kolkata" })?.toISOString() // "2026-11-25T18:30:00.000Z"
 * toDate({ date: "2026-11-26", timeZone: "UTC" })?.toISOString() // "2026-11-26T00:00:00.000Z"
 * toDate("2024-02-29T00:00:00+0530")?.toISOString() // "2024-02-28T18:30:00.000Z"
 * toDate("2026-11-26T00:00:00.123999Z")?.toISOString() // "2026-11-26T00:00:00.123Z"
 * toDate({ date: "2024-09-08", timeZone: "America/Santiago" })?.toISOString() // "2024-09-08T04:00:00.000Z"
 * toDate({ date: "2011-12-30", timeZone: "Pacific/Apia" }) // undefined
 * @see {@link parseIsoDate} Parses `YYYY-MM-DD` and returns `undefined` for invalid text.
 * @see {@link isValidDate} Reports whether a value is a real date.
 * @see {@link getDateParts} Reads the wall-clock fields of the result.
 * @see {@link createDate} Builds the instant for wall-clock fields in a time zone.
 */
export function toDate(
    input: DateInputType | ToDateArgumentsType,
): Date | undefined {
    const { date, timeZone }: ToDateArgumentsType = isArgumentsObject(input)
        ? input
        : { date: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    return readDateInput({ value: date, timeZone: zone });
}
