import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { shortWeekdayNames } from "../utils/english-names.util.js";
import { formatRfc2822Text } from "../utils/rfc2822.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { FormatRfc2822DateArgumentsType } from "./format-rfc2822-date.type.js";

/**
 * Formats a date as an RFC 2822 date with a numeric offset.
 *
 * The call takes the date itself or one arguments object. The offset
 * follows the zone at that instant, so New York is `-0400` in July and
 * `-0500` in January. When the zone's offset at that instant has seconds,
 * as many zones did before 1950, the instant is written in `+0000`,
 * because RFC 2822 offsets have no seconds, so `parseRfc2822Date` reads
 * back the same instant. A year outside 0 through 9999, a date that is
 * not usable, or an unusable zone gives `undefined`.
 *
 * @example
 * formatRfc2822Date({
 *     date: "2026-11-25T22:00:00.000Z",
 *     timeZone: "Asia/Kolkata",
 * }); // "Thu, 26 Nov 2026 03:30:00 +0530"
 * formatRfc2822Date({
 *     date: "2026-07-01T16:00:00Z",
 *     timeZone: "America/New_York",
 * }); // "Wed, 01 Jul 2026 12:00:00 -0400"
 * formatRfc2822Date({
 *     date: "2026-01-15T17:00:00Z",
 *     timeZone: "America/New_York",
 * }); // "Thu, 15 Jan 2026 12:00:00 -0500"
 * formatRfc2822Date({
 *     date: "2024-02-29T23:59:59Z",
 *     timeZone: "UTC",
 * }); // "Thu, 29 Feb 2024 23:59:59 +0000"
 * @see {@link parseRfc2822Date} Reads an RFC 2822 date.
 * @see {@link formatHttpDate} Writes the same instant in GMT.
 */
export function formatRfc2822Date(
    input: DateInputType | FormatRfc2822DateArgumentsType,
): string | undefined {
    const { date, timeZone }: FormatRfc2822DateArgumentsType =
        isArgumentsObject(input) ? input : { date: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const resolved = readDateInput({ value: date, timeZone: zone });
    if (resolved === undefined) return undefined;

    const zoned = readDateParts({
        epochMilliseconds: resolved.getTime(),
        timeZone: zone,
    });

    // RFC 2822 offsets have no seconds, so the instant is written in UTC.
    const parts = Number.isInteger(zoned.offsetMinutes)
        ? zoned
        : readDateParts({
              epochMilliseconds: resolved.getTime(),
              timeZone: "UTC",
          });
    const weekday = shortWeekdayNames[parts.weekday - 1] as string;

    return formatRfc2822Text({ ...parts, weekday });
}
