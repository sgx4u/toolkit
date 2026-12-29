import type { DateInputType } from "../types/date-input.type.js";
import type { WeekdayType } from "../types/time.type.js";
import { dateFromInstant, readDateInput } from "./date-input.util.js";
import {
    addGregorianDays,
    gregorianDayNumber,
    isoWeekdayNumber,
} from "./gregorian.util.js";
import { readDateParts, resolveTimeZone } from "./time-zone.util.js";
import { startOfExistingCivilDay } from "./wall-time.util.js";

/** How many ISO weeks a year contains. */
export function isoWeeksInYear(year: number): 52 | 53 {
    const december28 = isoWeekOfDate({ year, month: 12, day: 28 });

    return december28.week === 53 ? 53 : 52;
}

/**
 * Week of the month, from 1 through 6.
 */
export function weekOfMonth({
    year,
    month,
    day,
    weekStartsOn,
}: {
    year: number;
    month: number;
    day: number;
    weekStartsOn: WeekdayType;
}): number {
    const firstWeekday = isoWeekdayNumber({ year, month, day: 1 });
    const leadingDays = (firstWeekday - weekStartsOn + 7) % 7;

    return Math.floor((day + leadingDays - 1) / 7) + 1;
}

/**
 * Day of the year, from 1 through 366.
 */
export function dayOfYear({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): number {
    return (
        gregorianDayNumber({ year, month, day }) -
        gregorianDayNumber({ year, month: 1, day: 1 }) +
        1
    );
}

/** The first day of a locale's week, or Monday when the runtime has no week data. */
export function firstDayOfLocaleWeek(locale?: string): WeekdayType {
    const tag = locale ?? new Intl.DateTimeFormat().resolvedOptions().locale;
    // Older runtimes have the data as a property, and some have none.
    const intlLocale = new Intl.Locale(tag) as Intl.Locale & {
        getWeekInfo?: () => { firstDay: WeekdayType };
        weekInfo?: { firstDay: WeekdayType };
    };
    const info = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo;

    return info?.firstDay ?? 1;
}

/**
 * ISO week and week-year of a calendar date.
 *
 * Week 1 is the week that contains the first Thursday of the year. The
 * result can belong to the previous or next calendar year.
 *
 * @returns The ISO week, from 1 through 53, and the week-year.
 */
export function isoWeekOfDate({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): { week: number; weekYear: number } {
    return weekOfDate({
        year,
        month,
        day,
        weekStartsOn: 1,
        minimumDaysInFirstWeek: 4,
    });
}

/**
 * Week number for a week start and a minimum first-week length.
 */
export function weekOfDate({
    year,
    month,
    day,
    weekStartsOn,
    minimumDaysInFirstWeek,
}: {
    year: number;
    month: number;
    day: number;
    weekStartsOn: WeekdayType;
    minimumDaysInFirstWeek: number;
}): { week: number; weekYear: number } {
    const dayNumber = gregorianDayNumber({ year, month, day });
    const firstDayOf = (weekYear: number) =>
        firstDayOfWeekOne({ weekYear, weekStartsOn, minimumDaysInFirstWeek });
    let weekYear = year;
    if (dayNumber < firstDayOf(year)) {
        weekYear -= 1;
    } else if (dayNumber >= firstDayOf(year + 1)) {
        weekYear += 1;
    }

    const week = Math.floor((dayNumber - firstDayOf(weekYear)) / 7) + 1;

    return { week, weekYear };
}

/**
 * @returns The day number of the day that starts week 1.
 */
function firstDayOfWeekOne({
    weekYear,
    weekStartsOn,
    minimumDaysInFirstWeek,
}: {
    weekYear: number;
    weekStartsOn: WeekdayType;
    minimumDaysInFirstWeek: number;
}): number {
    const january1 = { year: weekYear, month: 1, day: 1 };
    const daysBefore = (isoWeekdayNumber(january1) - weekStartsOn + 7) % 7;
    const isWeekOne = 7 - daysBefore >= minimumDaysInFirstWeek;

    return gregorianDayNumber(january1) - daysBefore + (isWeekOne ? 0 : 7);
}

/**
 * The start of the next or previous day that falls on `weekday`.
 *
 * @returns The start of the chosen day, or `undefined` when the inputs are not usable.
 */
export function stepToWeekday({
    weekdayArguments,
    direction,
}: {
    weekdayArguments: {
        date: DateInputType;
        weekday: WeekdayType;
        includeCurrentDay?: boolean;
        timeZone?: string;
    };
    direction: 1 | -1;
}): Date | undefined {
    const {
        date,
        weekday,
        includeCurrentDay = false,
        timeZone: timeZoneOption,
    } = weekdayArguments;
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone });
    if (instant === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone,
    });
    let distance =
        direction === 1
            ? (weekday - parts.weekday + 7) % 7
            : (parts.weekday - weekday + 7) % 7;
    if (distance === 0 && !includeCurrentDay) {
        distance = 7;
    }

    // A zone that skipped the day whole has no such weekday that week, so
    // the search goes on to the same weekday one week further.
    for (const dayCount of [distance, distance + 7]) {
        const start = startOfExistingCivilDay({
            date: addGregorianDays({
                ...parts,
                dayCount: direction * dayCount,
            }),
            timeZone,
        });
        if (start !== undefined) return dateFromInstant(start);
    }

    return undefined;
}
