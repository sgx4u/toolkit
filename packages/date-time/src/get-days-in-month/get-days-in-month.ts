import { daysInGregorianMonth } from "../utils/gregorian.util.js";
import type { GetDaysInMonthArgumentsType } from "./get-days-in-month.type.js";

/**
 * Returns the number of days in a Gregorian month.
 *
 * February has 29 days in a leap year and 28 otherwise. `month` is `1` for
 * January through `12` for December. Year 0 and negative years follow the
 * proleptic Gregorian leap-year rule. A year or month that is not a finite
 * integer, or a month outside 1 through 12, gives `undefined`.
 *
 * @returns `28`, `29`, `30`, or `31`, or `undefined` when `year` or `month` is not usable.
 * @example
 * getDaysInMonth({ year: 2024, month: 2 }) // 29
 * getDaysInMonth({ year: 2023, month: 2 }) // 28
 * getDaysInMonth({ year: 1900, month: 2 }) // 28
 * getDaysInMonth({ year: 2000, month: 2 }) // 29
 * getDaysInMonth({ year: 2024, month: 4 }) // 30
 * @see {@link isLeapYear} Reports whether a year has a February 29.
 * @see {@link getDateParts} Reads the calendar fields of a date.
 * @see {@link getDayOfYear} Returns the day of the year, from 1 through 366.
 */
export function getDaysInMonth(
    getDaysInMonthArguments: GetDaysInMonthArgumentsType,
): 28 | 29 | 30 | 31 | undefined {
    const { year, month } = getDaysInMonthArguments;
    const isRealMonth = Number.isInteger(month) && month >= 1 && month <= 12;
    if (!Number.isInteger(year) || !isRealMonth) return undefined;

    return daysInGregorianMonth({ year, month }) as 28 | 29 | 30 | 31;
}
