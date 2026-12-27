import { getDateParts } from "../get-date-parts/get-date-parts.js";
import { isoWeekOfDate } from "../utils/week.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetIsoWeekYearArgumentsType } from "./get-iso-week-year.type.js";

/**
 * Returns the year the ISO week belongs to.
 *
 * The call takes the date itself or one arguments object. A date in the
 * last days of December can belong to week 1 of the next year, and the
 * first days of January can belong to the previous year. The week-year is
 * read from the wall-clock date in `timeZone`. A date that is not a real
 * date, or a time zone the runtime cannot use, gives `undefined`. The
 * input is not mutated.
 *
 * @example
 * getIsoWeekYear({ date: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // 2026
 * getIsoWeekYear({ date: "2025-12-31T00:00:00Z", timeZone: "UTC" }) // 2026
 * getIsoWeekYear({ date: "2023-01-01T00:00:00Z", timeZone: "UTC" }) // 2022
 * getIsoWeekYear({ date: "2021-01-01T00:00:00Z", timeZone: "UTC" }) // 2020
 * @see {@link getIsoWeek} Returns the ISO week number.
 * @see {@link getIsoWeeksInYear} Returns how many ISO weeks a year has.
 * @see {@link getDateOfIsoWeek} Returns the start of a day named by an ISO week.
 * @see {@link getWeekOfYear} Returns a week number with a chosen week start.
 * @see {@link getWeekYear} Returns the year of a locale-style week.
 */
export function getIsoWeekYear(
    input: DateInputType | GetIsoWeekYearArgumentsType,
): number | undefined {
    const parts = getDateParts(input);
    if (parts === undefined) return undefined;

    return isoWeekOfDate(parts).weekYear;
}
