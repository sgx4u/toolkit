import type { TimeOfDayType, WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";

/**
 * Days in each month of a non-leap year.
 *
 * Index 0 is unused so a month number from 1 to 12 can be used directly.
 */
const daysInCommonMonth: readonly number[] = [
    0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
];

/**
 * Wall-clock fields with no zone attached. Months are 1 through 12.
 */
export type GregorianPartsType = {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
};

/**
 * Whether the calendar day exists.
 *
 * @param day - Day of the month, starting at 1.
 */
export function isRealGregorianDay({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): boolean {
    if (month < 1 || month > 12 || day < 1) return false;

    return day <= daysInGregorianMonth({ year, month });
}

/**
 * ISO weekday of a Gregorian calendar date.
 *
 * @param month - Month number from 1 through 12.
 * @returns `1` for Monday through `7` for Sunday.
 */
export function ISOWeekdayNumber({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): WeekdayType {
    const dayNumber = gregorianDayNumber({ year, month, day });

    // Day 0, 1970-01-01, is a Thursday.
    return (((((dayNumber + 3) % 7) + 7) % 7) + 1) as WeekdayType;
}

/**
 * Moves a calendar date by a whole number of days.
 *
 * @param month - Month number from 1 through 12.
 * @param dayCount - Days to add. Negative values move backward.
 */
export function addGregorianDays({
    year,
    month,
    day,
    dayCount,
}: {
    year: number;
    month: number;
    day: number;
    dayCount: number;
}): { year: number; month: number; day: number } {
    return gregorianDateFromDayNumber(
        gregorianDayNumber({ year, month, day }) + dayCount,
    );
}

/**
 * Moves a calendar date by a whole number of months.
 *
 * The day is kept when the target month has it. Otherwise `constrain`
 * uses the month's last day and `reject` throws.
 *
 * @param month - Month number from 1 through 12.
 * @param monthCount - Months to add. Negative values move backward.
 * @param overflow - What to do when the day does not exist.
 * @throws {@link RangeError} When `overflow` is `"reject"` and the day does not exist.
 */
export function addGregorianMonths({
    year,
    month,
    day,
    monthCount,
    overflow,
    functionName,
}: {
    functionName: string;
    year: number;
    month: number;
    day: number;
    monthCount: number;
    overflow: "constrain" | "reject";
}): { year: number; month: number; day: number } {
    const monthIndex = month - 1 + monthCount;
    const nextYear = year + Math.floor(monthIndex / 12);
    const nextMonth = (((monthIndex % 12) + 12) % 12) + 1;
    const maximumDay = daysInGregorianMonth({
        year: nextYear,
        month: nextMonth,
    });
    if (day > maximumDay) {
        if (overflow === "reject") {
            throw new RangeError(
                `${functionName}: expected "duration" to land on a real day, but received day ${String(day)} of ${String(nextYear)}-${String(nextMonth).padStart(2, "0")}.`,
            );
        }

        return { year: nextYear, month: nextMonth, day: maximumDay };
    }

    return { year: nextYear, month: nextMonth, day };
}

/**
 * @param month - Month number from 1 through 12.
 * @returns The number of days in that month, or `0` when `month` is outside 1 through 12.
 */
export function daysInGregorianMonth({
    year,
    month,
}: {
    year: number;
    month: number;
}): number {
    if (month === 2 && isGregorianLeapYear(year)) return 29;

    return daysInCommonMonth[month] as number;
}

/**
 * Unix milliseconds for a UTC wall time.
 *
 * The result is plain arithmetic, so it stays exact for years 0 through 99
 * and for wall times just outside the range a `Date` can store.
 *
 * @param monthIndex - Month index from 0 through 11.
 * @param hour - Hour from 0 through 23.
 * @param minute - Minute from 0 through 59.
 * @param second - Second from 0 through 59.
 * @param millisecond - Millisecond from 0 through 999.
 */
export function UTCEpochMilliseconds({
    year,
    monthIndex,
    day,
    hour,
    minute,
    second,
    millisecond,
}: {
    year: number;
    monthIndex: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
}): number {
    return (
        gregorianDayNumber({ year, month: monthIndex + 1, day }) *
            MILLISECONDS_PER_DAY +
        ((hour * 60 + minute) * 60 + second) * 1_000 +
        millisecond
    );
}

/**
 * UTC wall-clock fields of an instant.
 *
 * @param epochMilliseconds - A whole millisecond, also outside the range a `Date` can store.
 * @returns The proleptic Gregorian fields in UTC.
 */
export function readUTCParts(epochMilliseconds: number): GregorianPartsType {
    const dayNumber = Math.floor(epochMilliseconds / MILLISECONDS_PER_DAY);
    const timeOfDay = epochMilliseconds - dayNumber * MILLISECONDS_PER_DAY;

    return {
        ...gregorianDateFromDayNumber(dayNumber),
        ...timeOfDayFromMilliseconds(timeOfDay),
    };
}

/** @param milliseconds - Whole milliseconds since midnight, below one day. */
export function timeOfDayFromMilliseconds(milliseconds: number): TimeOfDayType {
    return {
        hour: Math.floor(milliseconds / 3_600_000),
        minute: Math.floor(milliseconds / 60_000) % 60,
        second: Math.floor(milliseconds / 1_000) % 60,
        millisecond: milliseconds % 1_000,
    };
}

/** Days in 400 Gregorian years, after which the calendar repeats. */
const daysPerCycle = 146_097;

/**
 * Days from 1970-01-01 to a calendar date.
 *
 * The date is moved by whole cycles into 2000 through 2399, because
 * `Date.UTC` reads years 0 through 99 as 1900 through 1999 and has a limited
 * range. A month or day past its end carries into the next one. Parsers
 * compare the fields before and after to find a date that does not exist.
 */
export function gregorianDayNumber({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): number {
    const cycle = Math.floor(year / 400) - 5;

    return (
        Date.UTC(year - cycle * 400, month - 1, day) / MILLISECONDS_PER_DAY +
        cycle * daysPerCycle
    );
}

/**
 * The calendar date a whole number of days from 1970-01-01.
 *
 * @param dayNumber - A day number from {@link gregorianDayNumber}.
 */
function gregorianDateFromDayNumber(dayNumber: number): {
    year: number;
    month: number;
    day: number;
} {
    const cycle = Math.floor(dayNumber / daysPerCycle);
    const date = new Date(
        (dayNumber - cycle * daysPerCycle) * MILLISECONDS_PER_DAY,
    );

    return {
        year: date.getUTCFullYear() + cycle * 400,
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
    };
}

/**
 * Whether `year` has a February 29 in the proleptic Gregorian calendar.
 *
 * Year 0 is a leap year. A century year is a leap year only when it is
 * also divisible by 400. Negative years use the same rule.
 *
 * @param year - A Gregorian year. It is not range-checked.
 */
export function isGregorianLeapYear(year: number): boolean {
    if (year % 400 === 0) return true;
    if (year % 100 === 0) return false;

    return year % 4 === 0;
}
