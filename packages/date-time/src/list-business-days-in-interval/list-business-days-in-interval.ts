import type { WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import {
    startOfInstant,
    addDurationToInstant,
    adjacentDayStart,
} from "../utils/arithmetic.util.js";
import {
    isBusinessInstant,
    resolveBusinessCalendar,
    type ResolvedBusinessCalendarType,
} from "../utils/business.util.js";
import { rangeError } from "../utils/error.util.js";
import {
    addGregorianDays,
    UTCEpochMilliseconds,
} from "../utils/gregorian.util.js";
import { readInterval } from "../utils/interval.util.js";
import { readDateParts } from "../utils/time-zone.util.js";
import type { ListBusinessDaysInIntervalArgumentsType } from "./list-business-days-in-interval.type.js";

const maximumResultCount = 100_000;

/**
 * Lists the start of each business day that overlaps an interval.
 *
 * @returns A new array, oldest first.
 * @throws {@link RangeError} When the result would exceed 100000 days.
 * @example
 * listBusinessDaysInInterval({
 *   start: new Date("2026-11-27T00:00:00Z"),
 *   end: new Date("2026-11-30T00:00:00Z"),
 *   timeZone: "UTC",
 * }).length; // 1
 */
export function listBusinessDaysInInterval({
    start,
    end,
    workingDays,
    businessHours,
    holidays,
    timeZone,
}: ListBusinessDaysInIntervalArgumentsType): Date[] {
    const resolved = resolveBusinessCalendar({
        functionName: "listBusinessDaysInInterval",
        ...(workingDays !== undefined ? { workingDays } : {}),
        ...(businessHours !== undefined ? { businessHours } : {}),
        ...(holidays !== undefined ? { holidays } : {}),
        ...(timeZone !== undefined ? { timeZone } : {}),
    });
    const checked = readInterval({
        functionName: "listBusinessDaysInInterval",
        value: { start, end },
    });
    if (resolved.weekendDays.length === 7) return [];

    const businessDayCount = businessDayCountInFixedLengthZone({
        startEpochMilliseconds: checked.start.getTime(),
        endEpochMilliseconds: checked.end.getTime(),
        calendar: resolved,
    });
    if (
        businessDayCount !== undefined &&
        businessDayCount > maximumResultCount
    ) {
        throw rangeError({
            functionName: "listBusinessDaysInInterval",
            argumentName: "interval",
            requirement: "at most 100000 business days",
            value: {
                start,
                end,
            },
        });
    }

    let cursor = startOfInstant({
        functionName: "listBusinessDaysInInterval",
        epochMilliseconds: checked.start.getTime(),
        unit: "day",
        timeZone: resolved.timeZone,
        weekStartsOn: 1,
    });
    const dates: Date[] = [];
    while (cursor < checked.end.getTime()) {
        const next = adjacentDayStart({
            functionName: "listBusinessDaysInInterval",
            dayStart: cursor,
            direction: 1,
            timeZone: resolved.timeZone,
        });
        if (
            next > checked.start.getTime() &&
            isBusinessInstant({
                functionName: "listBusinessDaysInInterval",
                epochMilliseconds: cursor,
                calendar: resolved,
            })
        ) {
            dates.push(new Date(cursor));
            if (dates.length > maximumResultCount) {
                throw rangeError({
                    functionName: "listBusinessDaysInInterval",
                    argumentName: "interval",
                    requirement: "at most 100000 business days",
                    value: {
                        start,
                        end,
                    },
                });
            }
        }
        cursor = next;
    }

    return dates;
}

/**
 * Business days in the interval when a scan is not required.
 *
 * Holidays remove individual dates, so that count stays on the scan.
 * A zone that skips a civil day, or whose offset differs at the two
 * ends, also stays on the scan. The span is then not an exact run of
 * 24-hour days, and a civil-date count would include a day the zone
 * never had. Pacific/Apia skipped 2011-12-30.
 *
 * @returns The count, or `undefined` when the scan has to decide.
 */
function businessDayCountInFixedLengthZone({
    startEpochMilliseconds,
    endEpochMilliseconds,
    calendar,
}: {
    startEpochMilliseconds: number;
    endEpochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    if (calendar.holidays.length > 0) return undefined;

    const firstDayStart = startOfInstant({
        functionName: "listBusinessDaysInInterval",
        epochMilliseconds: startEpochMilliseconds,
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    if (firstDayStart >= endEpochMilliseconds) return 0;

    const firstParts = readDateParts({
        epochMilliseconds: firstDayStart,
        timeZone: calendar.timeZone,
    });
    const endDayStart = startOfInstant({
        functionName: "listBusinessDaysInInterval",
        epochMilliseconds: endEpochMilliseconds,
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    const endParts = readDateParts({
        epochMilliseconds:
            endDayStart < endEpochMilliseconds
                ? endEpochMilliseconds
                : endDayStart,
        timeZone: calendar.timeZone,
    });
    const lastDate =
        endDayStart < endEpochMilliseconds
            ? {
                  year: endParts.year,
                  month: endParts.month,
                  day: endParts.day,
              }
            : addGregorianDays({
                  year: endParts.year,
                  month: endParts.month,
                  day: endParts.day,
                  dayCount: -1,
              });
    const dayCount = inclusiveGregorianDayCount({
        first: {
            year: firstParts.year,
            month: firstParts.month,
            day: firstParts.day,
        },
        last: lastDate,
    });
    if (dayCount <= 0) return 0;

    const dayAfterLastStart = addDurationToInstant({
        functionName: "listBusinessDaysInInterval",
        epochMilliseconds: firstDayStart,
        duration: { days: dayCount },
        timeZone: calendar.timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
    if (dayAfterLastStart - firstDayStart !== dayCount * MILLISECONDS_PER_DAY) {
        return undefined;
    }

    return workingDayCountInSpan({
        firstWeekday: firstParts.weekday,
        dayCount,
        weekendDays: calendar.weekendDays,
    });
}

/** @returns Civil days from `first` through `last`, counting both ends. */
function inclusiveGregorianDayCount({
    first,
    last,
}: {
    first: { year: number; month: number; day: number };
    last: { year: number; month: number; day: number };
}): number {
    const firstEpochMilliseconds = UTCEpochMilliseconds({
        year: first.year,
        monthIndex: first.month - 1,
        day: first.day,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    });
    const lastEpochMilliseconds = UTCEpochMilliseconds({
        year: last.year,
        monthIndex: last.month - 1,
        day: last.day,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    });

    return (
        Math.round(
            (lastEpochMilliseconds - firstEpochMilliseconds) /
                MILLISECONDS_PER_DAY,
        ) + 1
    );
}

/**
 * Working weekdays in a run of civil days.
 *
 * @param firstWeekday - ISO weekday of the first day, `1` through `7`.
 * @param dayCount - How many civil days the run contains.
 */
function workingDayCountInSpan({
    firstWeekday,
    dayCount,
    weekendDays,
}: {
    firstWeekday: WeekdayType;
    dayCount: number;
    weekendDays: readonly WeekdayType[];
}): number {
    const workingDaysPerWeek = 7 - weekendDays.length;
    const fullWeekCount = Math.floor(dayCount / 7);
    let workingDayCount = fullWeekCount * workingDaysPerWeek;
    const remainderDayCount = dayCount % 7;
    for (let dayIndex = 0; dayIndex < remainderDayCount; dayIndex += 1) {
        const weekday = ((firstWeekday - 1 + dayIndex) % 7) + 1;
        const isWeekend = weekendDays.some(
            (weekendDay) => weekendDay === weekday,
        );
        if (!isWeekend) workingDayCount += 1;
    }

    return workingDayCount;
}
