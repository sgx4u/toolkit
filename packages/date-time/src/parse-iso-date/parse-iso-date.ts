import { isArgumentsObject } from "../utils/arguments.util.js";
import { dateFromWrittenWallTime } from "../utils/date-input.util.js";
import { parseCalendarText } from "../utils/date-string.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { ParseIsoDateArgumentsType } from "./parse-iso-date.type.js";

/**
 * Parses `YYYY-MM-DD` as midnight in a time zone.
 *
 * The call takes the text itself or one arguments object. An expanded
 * year such as `+012345` or `-000001` is accepted, and `-000000` is not.
 * An impossible day, such as February 30, a date-time string, or a day
 * outside the `Date` range gives `undefined`. Midnight uses compatible
 * disambiguation: a daylight-saving gap that skips midnight moves forward
 * to the first instant that exists, and a repeated midnight keeps the
 * earlier instant. In `America/Santiago`, `2024-09-08` is
 * `2024-09-08T04:00:00.000Z`. A day the zone skipped whole, such as
 * `2011-12-30` in `Pacific/Apia`, is not a date there and gives
 * `undefined`. An unusable zone gives `undefined`.
 *
 * @example
 * parseIsoDate({ value: "2026-11-26", timeZone: "UTC" })?.toISOString(); // "2026-11-26T00:00:00.000Z"
 * parseIsoDate({
 *     value: "2026-11-26",
 *     timeZone: "Asia/Kolkata",
 * })?.toISOString(); // "2026-11-25T18:30:00.000Z"
 * parseIsoDate({
 *     value: "2024-07-15",
 *     timeZone: "America/New_York",
 * })?.toISOString(); // "2024-07-15T04:00:00.000Z"
 * parseIsoDate({ value: "2024-02-30", timeZone: "UTC" }); // undefined
 * parseIsoDate({ value: "2011-12-30", timeZone: "Pacific/Apia" }); // undefined
 * @see {@link formatIsoDate} Writes `YYYY-MM-DD` in a zone.
 * @see {@link parseIsoDateTime} Reads a date-time with an offset.
 * @see {@link toDate} Accepts a date-only string or an instant.
 * @see {@link parseLocaleDate} Parses a numeric date written the way the locale writes it.
 * @see {@link reviveIsoDateTimes} A `JSON.parse` reviver that turns strict ISO date-times into dates.
 */
export function parseIsoDate(
    input: string | ParseIsoDateArgumentsType,
): Date | undefined {
    const { value, timeZone }: ParseIsoDateArgumentsType = isArgumentsObject(
        input,
    )
        ? input
        : { value: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const calendar = parseCalendarText(value);
    if (calendar === undefined) return undefined;

    return dateFromWrittenWallTime({
        parts: {
            ...calendar,
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone: zone,
        disambiguation: "compatible",
    });
}
