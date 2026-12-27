import { getDateParts } from "../get-date-parts/get-date-parts.js";
import { dayOfYear } from "../utils/week.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetDayOfYearArgumentsType } from "./get-day-of-year.type.js";

/**
 * Returns the day of the year, from 1 through 366.
 *
 * The call takes the date itself or one arguments object. The day is read
 * from the wall-clock date in `timeZone`, so an instant near midnight can
 * fall on a different day of the year in another zone. January 1 is day 1.
 * February 29 is day 60 in a leap year, and March 1 is day 61 in a leap
 * year and day 60 otherwise. December 31 is day 366 in a leap year and day
 * 365 otherwise. A date that is not a real date, or a time zone the runtime
 * cannot use, gives `undefined`. The input is not mutated.
 *
 * @example
 * getDayOfYear({ date: "2024-01-01T00:00:00Z", timeZone: "UTC" }) // 1
 * getDayOfYear({ date: "2024-03-01T00:00:00Z", timeZone: "UTC" }) // 61
 * getDayOfYear({ date: "2023-03-01T00:00:00Z", timeZone: "UTC" }) // 60
 * getDayOfYear({ date: "2024-12-31T00:00:00Z", timeZone: "UTC" }) // 366
 * @see {@link isLeapYear} Reports whether a year has a February 29.
 * @see {@link getQuarter} Returns the calendar quarter of a date.
 * @see {@link getDaysInMonth} Returns the number of days in a month.
 */
export function getDayOfYear(
    input: DateInputType | GetDayOfYearArgumentsType,
): number | undefined {
    const parts = getDateParts(input);
    if (parts === undefined) return undefined;

    return dayOfYear(parts);
}
