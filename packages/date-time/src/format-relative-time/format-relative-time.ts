import { isArgumentsObject } from "../utils/arguments.util.js";
import { calendarBoundariesBetween } from "../utils/arithmetic.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { isUsableLocale } from "../utils/locale.util.js";
import { chooseRelativeTime } from "../utils/relative-time.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { isCalendarUnit } from "../utils/unit.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { FormatRelativeTimeArgumentsType } from "./format-relative-time.type.js";

/**
 * Formats a date as relative time, such as `3 days ago` or `in 2 hours`.
 *
 * The call takes the date itself or one arguments object. The text comes from
 * `Intl.RelativeTimeFormat`. A millisecond result uses `Intl.NumberFormat`,
 * because relative time has no millisecond unit. Date-only strings, words and
 * calendar units follow `timeZone`. A `unit` of `"auto"` chooses the unit
 * from the elapsed time and does not choose weeks. A `numeric` of `"auto"`
 * writes a word such as `yesterday` or `next month` only when it is true on
 * the calendar, where a week starts on Monday. An hour and a day later, two
 * calendar days on, is `in 1 day`. A value of zero is never negative zero. An
 * unusable locale or zone, or a date or `now` that is not usable gives
 * `undefined`.
 *
 * @example
 * formatRelativeTime({
 *     date: "2026-01-04T00:00:00Z",
 *     now: "2026-01-01T00:00:00Z",
 *     locale: "en",
 * }); // "in 3 days"
 * formatRelativeTime({
 *     date: "2026-01-01T03:00:00Z",
 *     now: "2026-01-01T00:00:00Z",
 *     locale: "en",
 *     unit: "hour",
 * }); // "in 3 hours"
 * @see {@link getRelativeTimeParts} Returns the value and the unit before formatting.
 * @see {@link formatRelativeCalendarDay} Writes today, yesterday, or a weekday with a time.
 */
export function formatRelativeTime(
    input: DateInputType | FormatRelativeTimeArgumentsType,
): string | undefined {
    const {
        date,
        now,
        unit = "auto",
        style = "long",
        numeric = "auto",
        locale,
        timeZone,
    }: FormatRelativeTimeArgumentsType = isArgumentsObject(input)
        ? input
        : { date: input };
    if (!isUsableLocale(locale)) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone: zone });
    if (instant === undefined) return undefined;

    const reference = readNowInput({ now, timeZone: zone });
    if (reference === undefined) return undefined;

    const parts = chooseRelativeTime({
        laterEpoch: instant.getTime(),
        earlierEpoch: reference.getTime(),
        timeZone: zone,
        unit,
    });
    if (parts.unit === "millisecond") {
        return new Intl.NumberFormat(locale, {
            style: "unit",
            unit: "millisecond",
            unitDisplay: style,
        }).format(parts.value);
    }

    const { value, unit: chosenUnit } = parts;
    const calendarValue =
        numeric === "auto" && isCalendarUnit(chosenUnit)
            ? calendarBoundariesBetween({
                  laterEpoch: instant.getTime(),
                  earlierEpoch: reference.getTime(),
                  unit: chosenUnit,
                  timeZone: zone,
                  weekStartsOn: 1,
              })
            : value;
    // Words such as `tomorrow` and `this month` name a place on the calendar,
    // so they are only written when the calendar agrees. Below one unit apart,
    // the calendar alone tells which word is true.
    const usesCalendar = value === 0 || calendarValue === 0;

    return new Intl.RelativeTimeFormat(locale, {
        style,
        numeric: usesCalendar || calendarValue === value ? numeric : "always",
    }).format(usesCalendar ? calendarValue : value, chosenUnit);
}
