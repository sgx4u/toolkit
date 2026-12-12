import type { WeekdayType } from "../types/time.type.js";
import type { LocaleWeekInfoType } from "../types/calendar-grid.type.js";
import { gregorianDayNumber, isoWeekdayNumber } from "./gregorian.util.js";

/** How many ISO weeks a year contains. */
export function isoWeeksInYear(year: number): 52 | 53 {
    const december28 = isoWeekOfDate({ year, month: 12, day: 28 });
    return december28.week === 53 ? 53 : 52;
}

/**
 * Week of the month, from 1 through 6.
 *
 * @param month - Month from 1 through 12.
 * @param weekStartsOn - ISO weekday that starts the week.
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
 *
 * @param month - Month from 1 through 12.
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

/**
 * Week rules for a locale, or the ISO defaults when the runtime has none.
 *
 * @param locale - A BCP 47 tag. Omit it to use the runtime locale.
 */
export function localeWeekInfo(locale?: string): LocaleWeekInfoType {
    try {
        const tag =
            locale ?? new Intl.DateTimeFormat().resolvedOptions().locale;
        const intlLocale = new Intl.Locale(tag);
        const info = readWeekInfo(intlLocale);
        if (info !== undefined) return info;
    } catch {
        // The runtime locale can be missing week data. The ISO defaults apply.
    }

    return {
        firstDay: 1,
        weekendDays: [6, 7],
        minimumDaysInFirstWeek: 4,
    };
}

/**
 * ISO week and week-year of a calendar date.
 *
 * Week 1 is the week that contains the first Thursday of the year. The
 * result can belong to the previous or next calendar year.
 *
 * @param month - Month from 1 through 12.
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
 * @param intlLocale - A locale that may know its week rules.
 * @returns Normalized week rules, or `undefined` when the runtime has none.
 */
function readWeekInfo(intlLocale: Intl.Locale): LocaleWeekInfoType | undefined {
    const localeWithWeek = intlLocale as Intl.Locale & {
        getWeekInfo?: () => RuntimeWeekInfoType;
        weekInfo?: RuntimeWeekInfoType;
    };
    const info =
        typeof localeWithWeek.getWeekInfo === "function"
            ? localeWithWeek.getWeekInfo()
            : localeWithWeek.weekInfo;
    if (info?.firstDay === undefined || !Array.isArray(info.weekend)) {
        return undefined;
    }

    const firstDay = normalizeWeekday(info.firstDay);
    const weekendDays = info.weekend.map((day) => normalizeWeekday(day));
    const minimum = info.minimalDays ?? info.minimumDays ?? 4;
    if (
        firstDay === undefined ||
        weekendDays.some((day) => day === undefined)
    ) {
        return undefined;
    }

    return {
        firstDay,
        weekendDays: weekendDays.filter(
            (day): day is WeekdayType => day !== undefined,
        ),
        minimumDaysInFirstWeek: minimum,
    };
}

/**
 * Week number for a week start and a minimum first-week length.
 *
 * @param month - Month from 1 through 12.
 * @param weekStartsOn - ISO weekday that starts the week.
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
 * @param day - A weekday number that might already be ISO.
 * @returns The ISO weekday, or `undefined` when the number is outside 1 through 7.
 */
function normalizeWeekday(day: number): WeekdayType | undefined {
    if (day === 0) return 7;
    if (day >= 1 && day <= 7) return day as WeekdayType;

    return undefined;
}

/**
 * @param weekStartsOn - ISO weekday that starts the week.
 * @param minimumDaysInFirstWeek - Days of `weekYear` the first week must contain.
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

/** Week fields as `Intl.Locale` exposes them, under either name. */
type RuntimeWeekInfoType = {
    firstDay?: number;
    weekend?: readonly number[];
    minimalDays?: number;
    minimumDays?: number;
};
