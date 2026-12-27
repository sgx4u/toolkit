import type {
    MonthCalendarDayType,
    MonthCalendarGridType,
    MonthCalendarWeekType,
} from "../types/calendar-grid.type.js";
import {
    addGregorianDays,
    daysInGregorianMonth,
    isoWeekdayNumber,
} from "../utils/gregorian.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { CreateMonthCalendarGridArgumentsType } from "./create-month-calendar-grid.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";

/**
 * Builds the weeks that cover one month, for a calendar UI.
 *
 * Each day is the start of that day in `timeZone`. A day the zone skipped
 * whole, such as 2011-12-30 in `Pacific/Apia`, keeps its cell and has the
 * same start as the day after it. Leading and trailing days from the
 * neighboring months have `isInMonth: false`. Without `fixedWeekCount`, the
 * grid has four to six weeks, enough to cover the month. With
 * `fixedWeekCount`, the grid always has six weeks. A non-integer `year` or
 * `month`, a month outside 1 through 12, a time zone the runtime cannot use,
 * or a day outside the range of `Date` gives `undefined`. The result Dates
 * are new objects.
 *
 * @returns Four to six weeks, or exactly six when `fixedWeekCount` is `true`, or `undefined` when the inputs are not usable.
 * @example
 * createMonthCalendarGrid({ year: 2021, month: 2, timeZone: "UTC", weekStartsOn: 1 })?.weeks.length // 4
 * createMonthCalendarGrid({ year: 2024, month: 2, timeZone: "UTC" })?.weeks.length // 5
 * createMonthCalendarGrid({ year: 2024, month: 2, timeZone: "UTC", fixedWeekCount: true })?.weeks.length // 6
 * @see {@link getDateParts} Reads the calendar fields of a grid day.
 * @see {@link getIsoWeek} Returns the ISO week of a day.
 */
export function createMonthCalendarGrid(
    createMonthCalendarGridArguments: CreateMonthCalendarGridArgumentsType,
): MonthCalendarGridType | undefined {
    const {
        year,
        month,
        weekStartsOn = 1,
        timeZone: timeZoneOption,
        fixedWeekCount = false,
    } = createMonthCalendarGridArguments;

    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    if (!Number.isInteger(year) || !Number.isInteger(month)) return undefined;
    if (month < 1 || month > 12) return undefined;

    const firstWeekday = isoWeekdayNumber({
        year,
        month,
        day: 1,
    });
    const leading = (firstWeekday - weekStartsOn + 7) % 7;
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
                ...gridStart,
                dayCount: weekIndex * 7 + dayIndex,
            });

            const date = dateFromInstant(
                startOfCivilDay({ date: calendar, timeZone }),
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
