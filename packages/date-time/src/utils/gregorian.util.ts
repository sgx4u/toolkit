import type {
    CalendarDateType,
    TimeOfDayType,
    WeekdayType,
} from "../types/time.type.js";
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
 * ISO weekday of a day counted from 1970-01-01, which is a Thursday.
 *
 * @returns `1` for Monday through `7` for Sunday.
 */
export function weekdayOfDay(day: number): WeekdayType {
    return (((((day + 3) % 7) + 7) % 7) + 1) as WeekdayType;
}

/**
 * ISO weekday of a Gregorian calendar date.
 *
 * @returns `1` for Monday through `7` for Sunday.
 */
export function isoWeekdayNumber({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): WeekdayType {
    return weekdayOfDay(gregorianDayNumber({ year, month, day }));
}

/**
 * The nth weekday of a month, counted back from the end when `occurrence` is
 * negative.
 *
 * @returns The date, or `undefined` when the month has no such day.
 */
export function nthWeekdayOfMonth({
    year,
    month,
    weekday,
    occurrence,
}: {
    year: number;
    month: number;
    weekday: WeekdayType;
    occurrence: number;
}): CalendarDateType | undefined {
    const firstWeekday = isoWeekdayNumber({ year, month, day: 1 });
    const first = 1 + ((weekday - firstWeekday + 7) % 7);
    const length = daysInGregorianMonth({ year, month });
    const last = first + Math.floor((length - first) / 7) * 7;
    const day =
        occurrence > 0
            ? first + (occurrence - 1) * 7
            : last + (occurrence + 1) * 7;

    return day >= 1 && day <= length ? { year, month, day } : undefined;
}

/**
 * Moves a calendar date by a whole number of days.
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
 * uses the month's last day and `reject` gives `undefined`.
 *
 * @returns The date, or `undefined` when `overflow` is `"reject"` and the day does not exist.
 */
export function addGregorianMonths(
    move: CalendarDateType & { monthCount: number; overflow: "constrain" },
): CalendarDateType;
export function addGregorianMonths(
    move: CalendarDateType & {
        monthCount: number;
        overflow: "constrain" | "reject";
    },
): CalendarDateType | undefined;
export function addGregorianMonths({
    year,
    month,
    day,
    monthCount,
    overflow,
}: CalendarDateType & {
    monthCount: number;
    overflow: "constrain" | "reject";
}): CalendarDateType | undefined {
    const monthIndex = month - 1 + monthCount;
    const nextYear = year + Math.floor(monthIndex / 12);
    const nextMonth = (((monthIndex % 12) + 12) % 12) + 1;
    const maximumDay = daysInGregorianMonth({
        year: nextYear,
        month: nextMonth,
    });
    if (day > maximumDay) {
        if (overflow === "reject") return undefined;

        return { year: nextYear, month: nextMonth, day: maximumDay };
    }

    return { year: nextYear, month: nextMonth, day };
}

/** The number of days in a month, from 1 through 12, of a year. */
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
 */
export function utcEpochMilliseconds({
    year,
    month,
    day,
    hour,
    minute,
    second,
    millisecond,
}: GregorianPartsType): number {
    return (
        gregorianDayNumber({ year, month, day }) * MILLISECONDS_PER_DAY +
        // Written out, so a small import does not carry `millisecondOfDay`.
        ((hour * 60 + minute) * 60 + second) * 1_000 +
        millisecond
    );
}

/**
 * UTC wall-clock fields of an instant.
 *
 * @returns The proleptic Gregorian fields in UTC.
 */
export function readUtcParts(epochMilliseconds: number): GregorianPartsType {
    const dayNumber = Math.floor(epochMilliseconds / MILLISECONDS_PER_DAY);
    const timeOfDay = epochMilliseconds - dayNumber * MILLISECONDS_PER_DAY;

    return {
        ...gregorianDateFromDayNumber(dayNumber),
        ...timeOfDayFromMilliseconds(timeOfDay),
    };
}

/** Milliseconds since midnight on the wall clock. */
export function millisecondOfDay({
    hour,
    minute,
    second,
    millisecond,
}: TimeOfDayType): number {
    return ((hour * 60 + minute) * 60 + second) * 1_000 + millisecond;
}

/** The time of day a count of milliseconds, below one day, after midnight. */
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
 */
export function gregorianDateFromDayNumber(dayNumber: number): {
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
 * Whether a year is an integer whose days the `Date` range reaches, from
 * -271821 to 275760. Day arithmetic stays exact there; far beyond it a
 * day number loses precision and a day-by-day walk can stop moving.
 */
export function isDateRangeYear(year: number): boolean {
    return Number.isInteger(year) && year >= -271_821 && year <= 275_760;
}

/**
 * Whether `year` has a February 29 in the proleptic Gregorian calendar.
 *
 * Year 0 is a leap year. A century year is a leap year only when it is
 * also divisible by 400. Negative years use the same rule.
 */
export function isGregorianLeapYear(year: number): boolean {
    if (year % 400 === 0) return true;
    if (year % 100 === 0) return false;

    return year % 4 === 0;
}
