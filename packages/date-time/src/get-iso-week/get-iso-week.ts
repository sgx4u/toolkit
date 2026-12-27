import { getDateParts } from "../get-date-parts/get-date-parts.js";
import { isoWeekOfDate } from "../utils/week.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetIsoWeekArgumentsType } from "./get-iso-week.type.js";

/**
 * Returns the ISO 8601 week number, from 1 through 53.
 *
 * The call takes the date itself or one arguments object. ISO weeks start
 * on Monday, and week 1 is the week that contains the first Thursday of
 * the year. The week is read from the wall-clock date in `timeZone`. A
 * date in late December can belong to week 1 of the next year, and a date
 * in early January can belong to week 52 or 53 of the previous year. A
 * date that is not a real date, or a time zone the runtime cannot use,
 * gives `undefined`. The input is not mutated.
 *
 * @example
 * getIsoWeek({ date: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // 1
 * getIsoWeek({ date: "2025-12-31T00:00:00Z", timeZone: "UTC" }) // 1
 * getIsoWeek({ date: "2023-01-01T00:00:00Z", timeZone: "UTC" }) // 52
 * getIsoWeek({ date: "2021-01-01T00:00:00Z", timeZone: "UTC" }) // 53
 * @see {@link getIsoWeekYear} Returns the year the ISO week belongs to.
 * @see {@link getIsoWeeksInYear} Returns how many ISO weeks a year has.
 * @see {@link getDateOfIsoWeek} Returns the start of a day named by an ISO week.
 * @see {@link getWeekOfYear} Returns a week number with a chosen week start.
 * @see {@link createMonthCalendarGrid} Builds the weeks that cover one month, for a calendar UI.
 */
export function getIsoWeek(
    input: DateInputType | GetIsoWeekArgumentsType,
): number | undefined {
    const parts = getDateParts(input);
    if (parts === undefined) return undefined;

    return isoWeekOfDate(parts).week;
}
