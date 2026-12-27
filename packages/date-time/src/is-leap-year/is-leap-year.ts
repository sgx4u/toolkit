import { isGregorianLeapYear } from "../utils/gregorian.util.js";

/**
 * Reports whether a year has a February 29.
 *
 * The rule is the proleptic Gregorian rule. Year 0 is a leap year. A
 * century year is a leap year only when it is also divisible by 400, so
 * 1900 is not and 2000 is. Negative years follow the same rule, so -400 is
 * a leap year and -100 is not. A value that is not a finite integer is not
 * a leap year.
 *
 * @example
 * isLeapYear(2024) // true
 * isLeapYear(1900) // false
 * isLeapYear(2000) // true
 * isLeapYear(2023) // false
 * isLeapYear(0) // true
 * @see {@link getDaysInMonth} Returns the number of days in a month.
 * @see {@link getAge} Counts completed years, including a February 29 birthday.
 * @see {@link getDayOfYear} Returns the day of the year, which is 366 in a leap year.
 * @see {@link getNextAnniversary} Returns the start of the next anniversary of a date.
 */
export function isLeapYear(year: number): boolean {
    if (!Number.isInteger(year)) return false;

    return isGregorianLeapYear(year);
}
