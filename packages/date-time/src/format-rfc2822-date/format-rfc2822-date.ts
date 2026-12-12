import { readDateInput } from "../utils/date-input.util.js";
import { shortWeekdayNames } from "../utils/english-names.util.js";
import { formatRfc2822Text } from "../utils/rfc2822.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { FormatRfc2822DateArgumentsType } from "./format-rfc2822-date.type.js";

/**
 * Formats a date as an RFC 2822 date with a numeric offset.
 *
 * When the zone's offset at that instant has seconds, as many zones did
 * before 1950, the instant is written in `+0000`, so the text names the
 * same instant.
 *
 * @returns `Thu, 26 Nov 2026 03:30:00 +0530`, or `undefined` when `date` is not usable or its year is outside 0 through 9999.
 * @throws {@link RangeError} When the zone is unusable.
 * @example
 * formatRfc2822Date({
 *   date: "2026-11-25T22:00:00.000Z",
 *   timeZone: "Asia/Kolkata",
 * }); // "Thu, 26 Nov 2026 03:30:00 +0530"
 */
export function formatRfc2822Date({
    date,
    timeZone,
}: FormatRfc2822DateArgumentsType): string | undefined {
    const zone = resolveTimeZone({
        functionName: "formatRfc2822Date",
        timeZone,
    });
    const resolved = readDateInput({
        functionName: "formatRfc2822Date",
        value: date,
        timeZone: zone,
    });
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
    return formatRfc2822Text({
        weekday,
        day: parts.day,
        month: parts.month,
        year: parts.year,
        hour: parts.hour,
        minute: parts.minute,
        second: parts.second,
        offsetMinutes: parts.offsetMinutes,
    });
}
