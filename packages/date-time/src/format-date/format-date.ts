import { readDateInput } from "../utils/date-input.util.js";
import {
    formatWithPattern,
    readPattern,
} from "../utils/format-pattern.util.js";
import { isUsableLocale } from "../utils/locale.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { FormatDateArgumentsType } from "./format-date.type.js";

/**
 * Formats a date with Unicode CLDR field tokens.
 *
 * Text inside single quotes is copied literally, and `''` is one quote,
 * inside quoted text or outside it. Numeric fields use Latin digits. Month
 * names, weekday names, eras, day periods, and zone names come from `Intl`
 * in the Gregorian calendar. `MMM` and `MMMM` write the month name as it is
 * inside a date and `LLL` and `LLLL` write it on its own, so in Russian they
 * are `мая` and `май`. When the pattern has an era (`G`), `y` is the year of
 * the era, so year -4 is `BC 5`. `Y` and `w` are the ISO week-numbering year
 * and week in every locale, so the calendar year is `y`, not `Y`. `QQQ` and
 * `QQQQ` are English in every locale, `Q1` and `1st quarter`, because `Intl`
 * has no quarter names. `XXX` is `Z` when the offset is zero, and `X` adds
 * the minutes only when they are not zero. The `X` and `x` tokens round the
 * offset to whole minutes, so a zone whose offset has seconds is written
 * without them. `O` and `OOOO` keep the seconds, as `Intl` writes them. An
 * unsupported ASCII letter run, an unusable locale or zone, or a date that
 * is not usable gives `undefined`.
 *
 * @example
 * formatDate({
 *     date: "2026-11-25T22:00:00.000Z",
 *     pattern: "yyyy-MM-dd HH:mm",
 *     timeZone: "Asia/Kolkata",
 * }); // "2026-11-26 03:30"
 * formatDate({
 *     date: "2026-11-26T00:00:00Z",
 *     pattern: "MMMM",
 *     timeZone: "UTC",
 *     locale: "en-US",
 * }); // "November"
 * formatDate({
 *     date: "2026-11-26T03:30:00.000Z",
 *     pattern: "'Q'QQ yyyy",
 *     timeZone: "UTC",
 * }); // "Q04 2026"
 * formatDate({
 *     date: "2026-11-26T00:00:00.000Z",
 *     pattern: "XXX",
 *     timeZone: "UTC",
 * }); // "Z"
 * @see {@link formatIsoDate} Writes `YYYY-MM-DD` in the zone.
 * @see {@link parseDateWithPattern} Reads text written with the same tokens.
 * @see {@link getDateParts} Reads the fields the pattern uses.
 */
export function formatDate(
    formatDateArguments: FormatDateArgumentsType,
): string | undefined {
    const { date, pattern, timeZone, locale } = formatDateArguments;
    if (!isUsableLocale(locale)) return undefined;

    const pieces = readPattern({ pattern, forParsing: false });
    if (pieces === undefined) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const resolved = readDateInput({ value: date, timeZone: zone });
    if (resolved === undefined) return undefined;

    const instant = resolved.getTime();

    return formatWithPattern({
        parts: readDateParts({ epochMilliseconds: instant, timeZone: zone }),
        pieces,
        locale,
        timeZone: zone,
        instant,
    });
}
