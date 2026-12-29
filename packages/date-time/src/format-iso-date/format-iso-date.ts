import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { formatCalendarText } from "../utils/iso.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { FormatIsoDateArgumentsType } from "./format-iso-date.type.js";

/**
 * Formats the calendar date in a time zone as `YYYY-MM-DD`.
 *
 * The call takes the date itself or one arguments object. The date is the
 * wall-clock date in the zone, not the UTC date:
 * `2026-11-25T22:00:00Z` is still 25 November in UTC and is 26 November in
 * `Asia/Kolkata`. A year outside 0 through 9999 is an ISO 8601 expanded
 * year with a sign and six digits, such as `+012345-01-01` and
 * `-000001-01-01`. A date that is not usable, or a zone the runtime
 * cannot use, gives `undefined`.
 *
 * @example
 * formatIsoDate({
 *     date: "2026-11-25T22:00:00Z",
 *     timeZone: "Asia/Kolkata",
 * }); // "2026-11-26"
 * formatIsoDate({
 *     date: "2024-02-29T00:00:00Z",
 *     timeZone: "UTC",
 * }); // "2024-02-29"
 * @see {@link formatIsoDateTime} Writes the date, time, and offset.
 * @see {@link parseIsoDate} Reads a `YYYY-MM-DD` string.
 * @see {@link formatDate} Formats a date with Unicode CLDR field tokens.
 */
export function formatIsoDate(
    input: DateInputType | FormatIsoDateArgumentsType,
): string | undefined {
    const { date, timeZone }: FormatIsoDateArgumentsType = isArgumentsObject(
        input,
    )
        ? input
        : { date: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const resolved = readDateInput({ value: date, timeZone: zone });
    if (resolved === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: resolved.getTime(),
        timeZone: zone,
    });

    return formatCalendarText(parts);
}
