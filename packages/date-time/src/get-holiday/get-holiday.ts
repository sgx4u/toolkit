import type { HolidayType } from "../types/holiday.type.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    holidayOnDate,
    holidaysInYear,
    readHolidayRules,
} from "../utils/holiday.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetHolidayArgumentsType } from "./get-holiday.type.js";

/**
 * Returns the holiday that falls on a date, if any.
 *
 * Matching uses the calendar day in `timeZone`. By default the observed
 * substitute day matches. The original date matches as well. An observed
 * day can fall in the year before or after the holiday's own year, so
 * 2021-12-31 matches New Year's Day 2022 when that falls on a Saturday. On a
 * day with several holidays a `"public"` or `"bank"` one is returned before
 * an `"observance"` or `"optional"` one. Not
 * a holiday, a `date` that is not real, rules that cannot be used,
 * or an unusable zone gives `undefined`.
 *
 * @returns The holiday, or `undefined` when the day is not a holiday or the call has no usable answer.
 * @example
 * getHoliday({
 *     date: "2020-07-03T00:00:00Z",
 *     rules: [
 *         {
 *             name: "Independence Day",
 *             date: { kind: "fixed", month: 7, day: 4 },
 *             observed: "nearest-weekday",
 *         },
 *     ],
 *     timeZone: "UTC",
 * })?.name; // "Independence Day"
 * @example
 * getHoliday({
 *     date: "2020-07-03T00:00:00Z",
 *     rules: [
 *         {
 *             name: "Independence Day",
 *             date: { kind: "fixed", month: 7, day: 4 },
 *             observed: "nearest-weekday",
 *         },
 *     ],
 *     timeZone: "UTC",
 *     matchObservedDate: false,
 * })?.name; // undefined
 * @example
 * getHoliday({
 *     date: "2026-04-03T00:00:00Z",
 *     rules: [{ name: "Good Friday", date: { kind: "easter-offset", days: -2 } }],
 *     timeZone: "UTC",
 * })?.name; // "Good Friday"
 * @see {@link getHolidaysInYear} Expands the same rules for one year.
 * @see {@link isHoliday} Reports whether a date is in a configured holiday list.
 * @see {@link getObservedDate} Moves a weekend holiday to its substitute day.
 * @see {@link getEasterSunday} Returns Easter Sunday as a Gregorian calendar date.
 */
export function getHoliday(
    getHolidayArguments: GetHolidayArgumentsType,
): HolidayType | undefined {
    const {
        date,
        rules,
        timeZone,
        matchObservedDate = true,
    } = getHolidayArguments;

    const checkedRules = readHolidayRules({ rules });
    if (checkedRules === undefined) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const { year, month, day } = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });

    return holidayOnDate({
        date: { year, month, day },
        matchObservedDate,
        holidaysOfYear: (holidayYear) =>
            holidaysInYear({ year: holidayYear, rules: checkedRules }),
    });
}
