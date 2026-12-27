import { isoWeeksInYear } from "../utils/week.util.js";

/**
 * Returns the number of ISO weeks in a year.
 *
 * A year has 53 ISO weeks when 1 January is a Thursday, or when it is a
 * Wednesday in a leap year. 2020 and 2026 have 53 weeks. A year that is
 * not a finite integer gives `undefined`.
 *
 * @returns `53` when the year has an ISO week 53, otherwise `52`, or `undefined` when `year` is not an integer.
 * @example
 * getIsoWeeksInYear(2020) // 53
 * getIsoWeeksInYear(2021) // 52
 * getIsoWeeksInYear(2026) // 53
 * @see {@link getIsoWeek} Returns the ISO week number of a date.
 * @see {@link getIsoWeekYear} Returns the year the ISO week belongs to.
 * @see {@link getDateOfIsoWeek} Returns the start of a day named by an ISO week.
 */
export function getIsoWeeksInYear(year: number): 52 | 53 | undefined {
    if (!Number.isInteger(year)) return undefined;

    return isoWeeksInYear(year);
}
