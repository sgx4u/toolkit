import { isRealGregorianDay } from "./gregorian.util.js";
import type { GregorianPartsType } from "./gregorian.util.js";
import { parseOffsetText } from "./offset-text.util.js";

/**
 * A strict date string split into fields.
 *
 * `offsetMinutes` is present only for a date-time. `Z` is `0`. A calendar
 * date has no offset; the caller supplies the time zone.
 */
type StrictDateStringType = GregorianPartsType & { offsetMinutes?: number };

/**
 * A `YYYY-MM-DD` calendar date.
 *
 * A year outside 0 through 9999 is written with a sign and six digits, as
 * `Date.prototype.toISOString` writes it. `-000000` is not a year.
 */
export const datePattern =
    "(?<year>\\d{4}|\\+\\d{6}|-(?!000000)\\d{6})-(?<month>\\d{2})-(?<day>\\d{2})";

/** The time of an ISO date-time. `T` may be any case. */
export const timePattern =
    "[Tt](?<hour>\\d{2}):(?<minute>\\d{2})(?::(?<second>\\d{2})(?:\\.(?<fraction>\\d+))?)?";

const calendarDateExpression = /* @__PURE__ */ (() =>
    new RegExp(`^${datePattern}$`))();

/**
 * `YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm[:ss[.s…]](Z|±HH:mm|±HHmm)`.
 *
 * An extended offset may carry seconds, which zones used before 1972.
 */
const strictExpression = /* @__PURE__ */ (() =>
    new RegExp(
        `^${datePattern}(?:${timePattern}(?<offset>[Zz]|[+-](?:\\d{2}:\\d{2}(?::\\d{2})?|\\d{4})))?$`,
    ))();

/**
 * Parses a strict calendar date or date-time string.
 *
 * The text is checked directly. `Date.parse` overflows `2024-02-30` into
 * March and reads a missing offset in the local time zone. This parser
 * does neither. A date-time with no offset does not match.
 *
 * @returns The fields, or `undefined` when the text is not a real date.
 */
export function parseStrictDateString(
    value: string,
): StrictDateStringType | undefined {
    const groups = strictExpression.exec(value)?.groups;
    if (groups === undefined) return undefined;

    const parts = readDateTimeGroups(groups);
    if (parts === undefined || groups.offset === undefined) return parts;

    const offsetMinutes = parseOffsetText(groups.offset);

    return offsetMinutes === undefined
        ? undefined
        : { ...parts, offsetMinutes };
}

/**
 * Parses a `YYYY-MM-DD` string into a real calendar day.
 *
 * A year outside 0000 through 9999 is written with a sign and six digits,
 * such as `+012345` or `-000001`. `-000000` is not a year.
 *
 * @returns The calendar fields, or `undefined` when the day does not exist.
 */
export function parseCalendarText(
    value: string,
): { year: number; month: number; day: number } | undefined {
    const groups = calendarDateExpression.exec(value)?.groups;
    if (groups === undefined) return undefined;

    const date = {
        year: Number(groups.year),
        month: Number(groups.month),
        day: Number(groups.day),
    };

    return isRealGregorianDay(date) ? date : undefined;
}

/**
 * The fields of a match of `datePattern` and `timePattern`. A field without
 * text is 0, and fractional digits after the third are cut off.
 *
 * @returns The fields, or `undefined` when the day or the time does not exist.
 */
export function readDateTimeGroups(
    groups: Record<string, string | undefined>,
): GregorianPartsType | undefined {
    const parts = {
        year: Number(groups.year),
        month: Number(groups.month),
        day: Number(groups.day),
        hour: Number(groups.hour ?? 0),
        minute: Number(groups.minute ?? 0),
        second: Number(groups.second ?? 0),
        millisecond: Number((groups.fraction ?? "").slice(0, 3).padEnd(3, "0")),
    };

    return isRealGregorianDay(parts) &&
        parts.hour <= 23 &&
        parts.minute <= 59 &&
        parts.second <= 59
        ? parts
        : undefined;
}
