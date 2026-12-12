import { readDateInput } from "../utils/date-input.util.js";
import { formatCalendarText } from "../utils/iso.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { FormatIsoDateArgumentsType } from "./format-iso-date.type.js";

/**
 * Formats the calendar date in a time zone as `YYYY-MM-DD`.
 *
 * The date is the wall-clock date in the zone, not the UTC date.
 *
 * @returns The calendar date, or `undefined` when `date` is not a real date.
 * @throws {@link RangeError} When `timeZone` is not a usable zone.
 * @throws {@link TypeError} When `timeZone` is not a string.
 * @example
 * formatIsoDate({ date: "2026-11-25T22:00:00Z", timeZone: "Asia/Kolkata" }); // "2026-11-26"
 */
export function formatIsoDate({
    date,
    timeZone,
}: FormatIsoDateArgumentsType): string | undefined {
    const zone = resolveTimeZone({ functionName: "formatIsoDate", timeZone });
    const resolved = readDateInput({
        functionName: "formatIsoDate",
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: resolved.getTime(),
        timeZone: zone,
    });
    return formatCalendarText({
        year: parts.year,
        month: parts.month,
        day: parts.day,
    });
}
