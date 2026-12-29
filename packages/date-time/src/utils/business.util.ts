import type { BusinessCalendarType } from "../types/business.type.js";
import type {
    SpanType,
    ParsedRangeType,
    DayClockType,
} from "./civil-day.util.js";
import type { OpenTimelineType } from "./open-timeline.util.js";
import type { WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { readBusinessHours, weekendDaysOf } from "./business-config.util.js";
import {
    createDayClock,
    maximumDayNumber,
    rangeSpanOnDay,
} from "./civil-day.util.js";
import { millisecondOfDay, weekdayOfDay } from "./gregorian.util.js";
import { readConfiguredHolidays } from "./holiday.util.js";
import { createOpenTimeline } from "./open-timeline.util.js";
import { skippedDaysOf } from "./skipped-days.util.js";
import { maximumEpochMilliseconds, resolveTimeZone } from "./time-zone.util.js";

export const defaultWorkingDays: readonly WeekdayType[] = [1, 2, 3, 4, 5];
const defaultWorkingHours = [{ start: "09:00", end: "17:00" }] as const;
const maximumWorkingDays = 25_000;

/**
 * A business calendar with its defaults filled in and its holidays read.
 *
 * The functions here that move by, or count, business days need at least one
 * working weekday: read their calendar with `requireWorkingDay`.
 */
type ResolvedBusinessCalendarType = {
    /** ISO weekdays that are not working days. */
    weekendDays: readonly WeekdayType[];
    /** Working windows with parsed bounds. An empty list means the whole day. */
    ranges: readonly ParsedRangeType[];
    timeZone: string;
    clock: DayClockType;
    /** Every holiday, and every day the zone skipped, as a civil day number. */
    closedDays: ReadonlySet<number>;
    /** The closed days on a working weekday, sorted. */
    closedWorkingDays: readonly number[];
};

/**
 * A business calendar with its defaults filled in.
 *
 * @returns The calendar, or `undefined` when a window, a holiday, or the zone is not usable, or when `requireWorkingDay` is set and no weekday is open.
 */
export function resolveBusinessCalendar({
    workingDays = defaultWorkingDays,
    businessHours = defaultWorkingHours,
    holidays,
    timeZone,
    requireWorkingDay = false,
}: BusinessCalendarType & {
    /** Whether `workingDays` must name at least one weekday. */
    requireWorkingDay?: boolean;
}): ResolvedBusinessCalendarType | undefined {
    const weekendDays = weekendDaysOf(workingDays);
    if (requireWorkingDay && weekendDays.length === 7) return undefined;

    const ranges = readBusinessHours({ businessHours });
    if (ranges === undefined) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const holidayDays = readConfiguredHolidays({
        holidays,
        timeZone: zone,
    });
    if (holidayDays === undefined) return undefined;

    const closedDays = new Set([
        ...holidayDays.map((holiday) => holiday.day),
        ...skippedDaysOf(zone),
    ]);

    return {
        weekendDays,
        ranges,
        timeZone: zone,
        clock: createDayClock({ timeZone: zone }),
        closedDays,
        closedWorkingDays: [...closedDays]
            .filter((day) => !weekendDays.includes(weekdayOfDay(day)))
            .sort((first, second) => first - second),
    };
}

/**
 * Moves a whole number of business days, keeping the time of day.
 *
 * Zero returns the same instant. Otherwise the result is the `amount`th
 * business day after the start's calendar day, or before it for a negative
 * `amount`, so a start on a non-business day does not count.
 *
 * @returns The instant, or `undefined` when it is outside the range of `Date`.
 */
export function addBusinessInstant({
    epochMilliseconds,
    amount,
    calendar,
}: {
    epochMilliseconds: number;
    amount: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    if (amount === 0) return epochMilliseconds;
    // More days than the whole range of `Date` holds.
    if (Math.abs(amount) > 2 * maximumDayNumber) return undefined;

    const { day, millisecondOfDay } = calendar.clock.localOf({
        epochMilliseconds,
    });
    const target = businessDayAway({
        calendar,
        day,
        count: Math.abs(amount),
        direction: amount > 0 ? 1 : -1,
    });

    return withinDateRange(
        calendar.clock.wall({
            day: target,
            millisecondOfDay,
            shiftSkipped: true,
        }),
    );
}

/**
 * Start of the next or previous business day.
 *
 * @returns The instant, or `undefined` when it is outside the range of `Date`.
 */
export function adjacentBusinessDayStart({
    epochMilliseconds,
    direction,
    calendar,
}: {
    epochMilliseconds: number;
    direction: 1 | -1;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    const target = businessDayAway({
        calendar,
        day: calendar.clock.dayOf({ epochMilliseconds }),
        count: 1,
        direction,
    });

    return withinDateRange(calendar.clock.startOf({ day: target }));
}

/**
 * Business days in `[earlier, later)` by calendar day.
 *
 * @returns The signed count. The calendar day of `later` is excluded.
 */
export function businessDaysBetween({
    laterEpoch,
    earlierEpoch,
    calendar,
}: {
    laterEpoch: number;
    earlierEpoch: number;
    calendar: ResolvedBusinessCalendarType;
}): number {
    const laterDay = calendar.clock.dayOf({ epochMilliseconds: laterEpoch });
    const earlierDay = calendar.clock.dayOf({
        epochMilliseconds: earlierEpoch,
    });

    return laterDay >= earlierDay
        ? businessDayCount({ calendar, from: earlierDay, to: laterDay })
        : -businessDayCount({ calendar, from: laterDay, to: earlierDay });
}

/**
 * The start of each business day that overlaps `[start, end)`.
 *
 * A day that starts before the range of `Date` is left out.
 *
 * @returns The day starts, oldest first, or `undefined` when more than `limit` days match.
 */
export function businessDayStarts({
    startEpoch,
    endEpoch,
    calendar,
    limit,
}: {
    startEpoch: number;
    endEpoch: number;
    calendar: ResolvedBusinessCalendarType;
    limit: number;
}): number[] | undefined {
    if (endEpoch <= startEpoch || calendar.weekendDays.length === 7) return [];

    const first = calendar.clock.dayOf({ epochMilliseconds: startEpoch });
    const last = calendar.clock.dayOf({ epochMilliseconds: endEpoch - 1 });
    if (businessDayCount({ calendar, from: first, to: last + 1 }) > limit) {
        return undefined;
    }

    const starts: number[] = [];
    for (let day = first; day <= last; day += 1) {
        if (isBusinessDay({ calendar, day })) {
            const start = withinDateRange(calendar.clock.startOf({ day }));
            if (start !== undefined) starts.push(start);
        }
    }

    return starts;
}

/**
 * Moves by working time only.
 *
 * @returns The instant, or `undefined` when it is outside the range of `Date` or the move touches more than 25000 working days.
 */
export function addBusinessMilliseconds({
    epochMilliseconds,
    milliseconds,
    calendar,
}: {
    epochMilliseconds: number;
    milliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    if (milliseconds === 0) return epochMilliseconds;
    if (
        Math.abs(milliseconds) / longestWorkingDay(calendar) >
        maximumWorkingDays
    ) {
        return undefined;
    }

    const timeline = businessTimeline({ calendar });
    const forward = milliseconds > 0;
    let remaining = Math.abs(milliseconds);
    let cursor = epochMilliseconds;
    for (;;) {
        const span = forward
            ? timeline.spanFrom({ epochMilliseconds: cursor })
            : timeline.spanBefore({ epochMilliseconds: cursor });
        if (span === undefined) return undefined;

        const available = span.end - span.start;
        if (remaining <= available) {
            return withinDateRange(
                forward ? span.start + remaining : span.end - remaining,
            );
        }

        remaining -= available;
        cursor = forward ? span.end : span.start;
    }
}

/**
 * Working hours between two instants.
 *
 * @returns Signed hours. A fraction is a partial hour. `undefined` when the span touches more than 25000 working days.
 */
export function businessHoursBetween({
    laterEpoch,
    earlierEpoch,
    calendar,
}: {
    laterEpoch: number;
    earlierEpoch: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    const sign = laterEpoch >= earlierEpoch ? 1 : -1;
    const start = Math.min(laterEpoch, earlierEpoch);
    const end = Math.max(laterEpoch, earlierEpoch);
    if (start === end) return 0;

    const first = calendar.clock.dayOf({ epochMilliseconds: start });
    const last = calendar.clock.dayOf({ epochMilliseconds: end });
    if (
        businessDayCount({ calendar, from: first, to: last + 1 }) >
        maximumWorkingDays
    ) {
        return undefined;
    }

    // The days are counted above, so the search needs no limit of its own.
    const timeline = businessTimeline({
        calendar,
        maximumDays: Number.POSITIVE_INFINITY,
    });
    let cursor = start;
    let total = 0;
    while (cursor < end) {
        const span = timeline.spanFrom({ epochMilliseconds: cursor });
        if (span === undefined) return undefined;
        if (span.start >= end) break;

        total += Math.min(span.end, end) - span.start;
        cursor = span.end;
    }

    // Adding 0 turns the -0 of an empty reversed span into 0.
    return (sign * total) / 3_600_000 + 0;
}

/**
 * The instant itself when it is open, otherwise the next opening.
 *
 * @returns The instant, or `undefined` when it is outside the range of `Date`.
 */
export function nextBusinessOpening({
    epochMilliseconds,
    calendar,
}: {
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    const span = businessTimeline({ calendar }).spanFrom({ epochMilliseconds });
    if (span === undefined) return undefined;

    return withinDateRange(span.start);
}

/** Whether an instant is inside working hours on a business day. */
export function isInsideWorkingHours({
    epochMilliseconds,
    calendar,
}: {
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): boolean {
    return businessTimeline({ calendar }).isOpen({ epochMilliseconds });
}

/** Whether the calendar day of an instant is a business day. */
export function isBusinessInstant({
    epochMilliseconds,
    calendar,
}: {
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): boolean {
    return isBusinessDay({
        calendar,
        day: calendar.clock.dayOf({ epochMilliseconds }),
    });
}

/** Whether a civil day is a working weekday and not closed. */
function isBusinessDay({
    calendar,
    day,
}: {
    calendar: ResolvedBusinessCalendarType;
    day: number;
}): boolean {
    return (
        !calendar.weekendDays.includes(weekdayOfDay(day)) &&
        !calendar.closedDays.has(day)
    );
}

/** The most working milliseconds one business day can hold, with a clock change. */
function longestWorkingDay(calendar: ResolvedBusinessCalendarType): number {
    const day = MILLISECONDS_PER_DAY + 3_600_000;
    if (calendar.ranges.length === 0) return day;

    return Math.min(
        day,
        3_600_000 +
            calendar.ranges.reduce(
                (total, range) =>
                    total +
                    (range.overnight
                        ? MILLISECONDS_PER_DAY -
                          millisecondOfDay(range.start) +
                          millisecondOfDay(range.end)
                        : millisecondOfDay(range.end) -
                          millisecondOfDay(range.start)),
                0,
            ),
    );
}

/** The open time of a calendar: working windows on business days. */
function businessTimeline({
    calendar,
    maximumDays = maximumWorkingDays,
}: {
    calendar: ResolvedBusinessCalendarType;
    maximumDays?: number;
}): OpenTimelineType {
    const { clock, ranges } = calendar;

    return createOpenTimeline({
        clock,
        maximumDays,
        spansStartingOn: ({ day }): SpanType[] => {
            if (!isBusinessDay({ calendar, day })) return [];
            if (ranges.length === 0) {
                return [
                    {
                        start: clock.startOf({ day }),
                        end: clock.startOf({ day: day + 1 }),
                    },
                ];
            }

            const nextDayOpen = isBusinessDay({ calendar, day: day + 1 });

            return ranges.flatMap((range) => {
                const span = rangeSpanOnDay({ clock, day, range, nextDayOpen });

                return span === undefined ? [] : [span];
            });
        },
        adjacentActiveDay: ({ day, direction }) =>
            neighbouringBusinessDay({ calendar, day, direction }),
    });
}

/** The next or previous business day, found by stepping when it is near. */
function neighbouringBusinessDay({
    calendar,
    day,
    direction,
}: {
    calendar: ResolvedBusinessCalendarType;
    day: number;
    direction: 1 | -1;
}): number {
    for (let step = 1; step <= 14; step += 1) {
        if (isBusinessDay({ calendar, day: day + direction * step })) {
            return day + direction * step;
        }
    }

    return businessDayAway({ calendar, day, count: 1, direction });
}

/**
 * The business day `count` business days after, or before, a day.
 *
 * It counts business days with whole weeks and a search over the holidays,
 * so a distant answer costs no more than a near one.
 *
 * @returns The day. It can lie outside the range of `Date`.
 */
function businessDayAway({
    calendar,
    day,
    count,
    direction,
}: {
    calendar: ResolvedBusinessCalendarType;
    day: number;
    count: number;
    direction: 1 | -1;
}): number {
    const weeks = Math.ceil(count / (7 - calendar.weekendDays.length));

    let low = 1;
    let high = (weeks + calendar.closedWorkingDays.length + 1) * 7;

    const reaches = (distance: number): boolean =>
        direction === 1
            ? businessDayCount({
                  calendar,
                  from: day + 1,
                  to: day + distance + 1,
              }) >= count
            : businessDayCount({ calendar, from: day - distance, to: day }) >=
              count;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (reaches(middle)) {
            high = middle;
        } else {
            low = middle + 1;
        }
    }

    return day + direction * low;
}

/** Business days in `[from, to)`, counted with whole weeks and a search over the holidays. */
function businessDayCount({
    calendar,
    from,
    to,
}: {
    calendar: ResolvedBusinessCalendarType;
    from: number;
    to: number;
}): number {
    const weekCount = Math.floor((to - from) / 7);
    let count = weekCount * (7 - calendar.weekendDays.length);
    for (let day = from + weekCount * 7; day < to; day += 1) {
        if (!calendar.weekendDays.includes(weekdayOfDay(day))) count += 1;
    }

    return (
        count -
        (firstIndexAtOrAfter(calendar.closedWorkingDays, to) -
            firstIndexAtOrAfter(calendar.closedWorkingDays, from))
    );
}

/** The first index whose value is at least `value` in an ascending list. */
function firstIndexAtOrAfter(sorted: readonly number[], value: number): number {
    let low = 0;
    let high = sorted.length;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if ((sorted[middle] as number) < value) {
            low = middle + 1;
        } else {
            high = middle;
        }
    }

    return low;
}

/** The time, or `undefined` when it is outside the range of `Date`. */
function withinDateRange(epochMilliseconds: number): number | undefined {
    return Math.abs(epochMilliseconds) <= maximumEpochMilliseconds
        ? epochMilliseconds
        : undefined;
}
