import type {
    MonthCalendarDayType,
    MonthCalendarGridType,
    MonthCalendarWeekType,
} from "../types/calendar-grid.type.js";
import {
    addGregorianDays,
    daysInGregorianMonth,
    ISOWeekdayNumber,
} from "../utils/gregorian.util.js";
import {
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import type { CreateMonthCalendarGridArgumentsType } from "./create-month-calendar-grid.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";

/**
 * Builds the weeks that cover one month, for a calendar UI.
 *
 * Each day is the start of that day in the zone. Leading and trailing
 * days from the neighboring months have `isInMonth: false`. With
 * `fixedWeekCount`, the grid always has six weeks.
 *
 * @returns Four to six weeks, or exactly six when `fixedWeekCount` is `true`, or `undefined` when `year` or `month` is not usable.
 * @throws {@link RangeError} When `weekStartsOn` is invalid or `timeZone` is unusable.
 * @example
 * createMonthCalendarGrid({
 *   year: 2021,
 *   month: 2,
 *   timeZone: "UTC",
 *   weekStartsOn: 1,
 * })?.weeks.length; // 4
 */
export function createMonthCalendarGrid({
    year,
    month,
    weekStartsOn,
    timeZone,
    fixedWeekCount,
}: CreateMonthCalendarGridArgumentsType): MonthCalendarGridType | undefined {
    const weekStart = resolveWeekStartsOn({
        weekStartsOn: weekStartsOn,
        functionName: "createMonthCalendarGrid",
    });
    const zone = resolveTimeZone({
        functionName: "createMonthCalendarGrid",
        timeZone,
    });
    if (!Number.isInteger(year) || !Number.isInteger(month)) return undefined;
    if (month < 1 || month > 12) return undefined;

    const firstWeekday = ISOWeekdayNumber({
        year,
        month,
        day: 1,
    });
    const leading = (firstWeekday - weekStart + 7) % 7;
    const length = daysInGregorianMonth({
        year,
        month,
    });
    const weekCount = fixedWeekCount ? 6 : Math.ceil((leading + length) / 7);
    const gridStart = addGregorianDays({
        year,
        month,
        day: 1,
        dayCount: -leading,
    });
    const weeks: MonthCalendarWeekType[] = [];

    for (let weekIndex = 0; weekIndex < weekCount; weekIndex += 1) {
        const days: MonthCalendarDayType[] = [];

        for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
            const calendar = addGregorianDays({
                year: gridStart.year,
                month: gridStart.month,
                day: gridStart.day,
                dayCount: weekIndex * 7 + dayIndex,
            });

            const date = dateFromInstant(
                startOfCivilDay({ date: calendar, timeZone: zone }),
            );
            if (date === undefined) return undefined;

            days.push({
                date,
                isInMonth: calendar.year === year && calendar.month === month,
            });
        }

        weeks.push({ days });
    }

    return { year, month, weeks };
}
