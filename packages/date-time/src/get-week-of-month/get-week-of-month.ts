import { getDateParts } from "../get-date-parts/get-date-parts.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { weekOfMonth } from "../utils/week.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetWeekOfMonthArgumentsType } from "./get-week-of-month.type.js";

/**
 * Returns the week of the month, from 1 through 6.
 *
 * The call takes the date itself or one arguments object. The first week is
 * the week that contains day 1, starting on `weekStartsOn`. The default start
 * is Monday. A month of 30 or 31 days that starts late in the week reaches
 * week 6. The week is read from the wall-clock date in `timeZone`. A date
 * that is not a real date or a time zone the runtime cannot use gives
 * `undefined`. The input is not mutated.
 *
 * @example
 * getWeekOfMonth({ date: "2026-11-01T00:00:00Z", timeZone: "UTC" }) // 1
 * getWeekOfMonth({ date: "2026-11-26T00:00:00Z", timeZone: "UTC" }) // 5
 * getWeekOfMonth({ date: "2026-11-26T00:00:00Z", timeZone: "UTC", weekStartsOn: 7 }) // 4
 * getWeekOfMonth({ date: "2026-03-31T00:00:00Z", timeZone: "UTC" }) // 6
 * @see {@link getWeekOfYear} Returns the week of the year.
 * @see {@link getNthWeekdayOfMonth} Returns the nth weekday of a month.
 */
export function getWeekOfMonth(
    input: DateInputType | GetWeekOfMonthArgumentsType,
): number | undefined {
    const { weekStartsOn = 1 } = isArgumentsObject(input) ? input : {};

    const parts = getDateParts(input);
    if (parts === undefined) return undefined;

    return weekOfMonth({
        ...parts,
        weekStartsOn,
    });
}
