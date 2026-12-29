import { dateFromInstant } from "../utils/date-input.util.js";
import {
    addGregorianDays,
    isDateRangeYear,
    isoWeekdayNumber,
} from "../utils/gregorian.util.js";
import { readIntegerInRange } from "../utils/integer.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { startOfExistingCivilDay } from "../utils/wall-time.util.js";
import { isoWeeksInYear } from "../utils/week.util.js";
import type { GetDateOfIsoWeekArgumentsType } from "./get-date-of-iso-week.type.js";

/**
 * Returns the start of a day named by an ISO week-numbering year, week and
 * weekday.
 *
 * ISO week 1 is the week that contains the first Thursday of `year`, and
 * it can start in the previous calendar year: 2026-W01-1 is 2025-12-29.
 * The last week of a year can end in the next calendar year. `weekday`
 * defaults to Monday. The result is the start of that day in `timeZone`,
 * as a new `Date`. For that result, `getIsoWeekYear` gives `year` and
 * `getIsoWeek` gives `week`. A year that is not an integer whose days the
 * `Date` range reaches, a week that is not an integer in range, week 53 in a year that has 52 ISO weeks, a time zone the runtime
 * cannot use, a day the zone skipped whole, such as 2011-12-30 in
 * `Pacific/Apia`, or a day whose start lies outside the range of `Date`
 * gives `undefined`.
 *
 * @example
 * getDateOfIsoWeek({ year: 2026, week: 1, timeZone: "UTC" })?.toISOString() // "2025-12-29T00:00:00.000Z"
 * getDateOfIsoWeek({ year: 2026, week: 1, weekday: 7, timeZone: "UTC" })?.toISOString() // "2026-01-04T00:00:00.000Z"
 * getDateOfIsoWeek({ year: 2026, week: 53, weekday: 7, timeZone: "UTC" })?.toISOString() // "2027-01-03T00:00:00.000Z"
 * getDateOfIsoWeek({ year: 2021, week: 53, timeZone: "UTC" }) // undefined
 * @see {@link getIsoWeek} Returns the ISO week number of a date.
 * @see {@link getIsoWeekYear} Returns the year the ISO week belongs to.
 * @see {@link getIsoWeeksInYear} Returns how many ISO weeks a year has.
 */
export function getDateOfIsoWeek(
    getDateOfIsoWeekArguments: GetDateOfIsoWeekArgumentsType,
): Date | undefined {
    const {
        year,
        week,
        weekday = 1,
        timeZone: timeZoneOption,
    } = getDateOfIsoWeekArguments;
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;
    if (!isDateRangeYear(year)) return undefined;

    const weekNumber = readIntegerInRange({
        value: week,
        minimum: 1,
        maximum: isoWeeksInYear(year),
    });
    if (weekNumber === undefined) return undefined;

    const date = calendarDateOfIsoWeek({
        year,
        week: weekNumber,
        weekday,
    });
    const start = startOfExistingCivilDay({ date, timeZone });

    return start === undefined ? undefined : dateFromInstant(start);
}

/** The Gregorian calendar date of an ISO week and weekday. */
function calendarDateOfIsoWeek({
    year,
    week,
    weekday,
}: {
    year: number;
    week: number;
    weekday: number;
}): { year: number; month: number; day: number } {
    const january4 = { year, month: 1, day: 4 };

    return addGregorianDays({
        ...january4,
        dayCount: (week - 1) * 7 + weekday - isoWeekdayNumber(january4),
    });
}
