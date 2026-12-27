import { readDateInput } from "../utils/date-input.util.js";
import { gregorianDayNumber } from "../utils/gregorian.util.js";
import { readConfiguredHolidays } from "../utils/holiday.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    IsHolidayArgumentsType,
    HolidayCheckType,
} from "./is-holiday.type.js";

/**
 * Reports whether a date is one of the given holidays.
 *
 * The call takes the date itself or one arguments object. Matching uses the
 * calendar day in `timeZone`. A date-only holiday string is that day in the
 * same zone. The first match wins. Every entry of `holidays` is checked,
 * whether or not it matches. A date that is not real returns `false`, or
 * `{ isHoliday: false }` when `includeName` is true. An entry with no name
 * omits `name`. Omitted `holidays` matches nothing. An unusable holiday
 * list or zone returns `false`, or `{ isHoliday: false }` when `includeName`
 * is true. A date-only holiday on a day the zone
 * skipped, such as 2011-12-30 in `Pacific/Apia`, does not mark the next
 * day.
 *
 * @returns `false` when the day is not a holiday or `date` is not a real date. With `includeName: true`, `{ isHoliday, name? }`.
 * @example
 * isHoliday({
 *     date: "2026-01-26",
 *     holidays: [{ date: "2026-01-26", name: "Republic Day" }],
 *     timeZone: "Asia/Kolkata",
 * }); // true
 * @see {@link isBusinessDay} Reports whether a date falls on a business day.
 * @see {@link getHoliday} Finds a holiday from rules.
 * @see {@link getHolidaysInYear} Expands holiday rules for one Gregorian year.
 */
export function isHoliday(
    input: IsHolidayArgumentsType & { includeName: true },
): HolidayCheckType;
export function isHoliday(
    input: DateInputType | (IsHolidayArgumentsType & { includeName?: false }),
): boolean;
export function isHoliday(
    input: DateInputType | IsHolidayArgumentsType,
): boolean | HolidayCheckType;
export function isHoliday(
    input: DateInputType | IsHolidayArgumentsType,
): boolean | HolidayCheckType {
    const {
        date,
        holidays,
        timeZone,
        includeName = false,
    } = isArgumentsObject(input) ? input : { date: input };

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) {
        return includeName ? { isHoliday: false } : false;
    }

    const entries = readConfiguredHolidays({
        holidays,
        timeZone: zone,
    });
    if (entries === undefined) {
        return includeName ? { isHoliday: false } : false;
    }

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    const day =
        instant === undefined
            ? undefined
            : gregorianDayNumber(
                  readDateParts({
                      epochMilliseconds: instant.getTime(),
                      timeZone: zone,
                  }),
              );
    const match = entries.find((entry) => entry.day === day);
    if (!includeName) return match !== undefined;
    if (match?.name === undefined) return { isHoliday: match !== undefined };

    return { isHoliday: true, name: match.name };
}
