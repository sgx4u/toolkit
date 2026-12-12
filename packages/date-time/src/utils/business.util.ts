import type { BusinessCalendarType } from "../types/business.type.js";
import type { SpanType } from "./civil-day.util.js";
import type { OpenTimelineType } from "./open-timeline.util.js";
import type { ParsedRangeType } from "./civil-day.util.js";
import type { TimeOfDayType, WeekdayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import {
    assertWorkingDays,
    readBusinessHours,
} from "./business-config.util.js";
import {
    createDayClock,
    rangeSpanOnDay,
    weekdayOfDay,
    type DayClockType,
} from "./civil-day.util.js";
import { readConfiguredHolidays } from "./holiday.util.js";
import { createOpenTimeline } from "./open-timeline.util.js";
import { readDateParts, resolveTimeZone } from "./time-zone.util.js";

const defaultWorkingDays: readonly WeekdayType[] = [1, 2, 3, 4, 5];
const defaultWorkingHours = [{ start: "09:00", end: "17:00" }] as const;
const maximumWorkingDays = 25_000;
const maximumDayNumber = 100_000_001;

/** A business calendar with its defaults filled in and its holidays read. */
export type ResolvedBusinessCalendarType = {
    /** ISO weekdays that are not working days. */
    weekendDays: readonly WeekdayType[];
    /** Working windows with parsed bounds. An empty list means the whole day. */
    ranges: readonly ParsedRangeType[];
    timeZone: string;
    clock: DayClockType;
    /** Every holiday as a civil day number. */
    holidayDays: ReadonlySet<number>;
    /** Holidays on a working weekday, sorted. */
    closedWorkingDays: readonly number[];
};

/** @param calendar - The caller's calendar, or `undefined` for the defaults. */
export function resolveBusinessCalendar({
    workingDays,
    businessHours,
    holidays,
    timeZone,
    functionName,
}: BusinessCalendarType & {
    functionName: string;
}): ResolvedBusinessCalendarType {
    const open =
        workingDays === undefined
            ? defaultWorkingDays
            : assertWorkingDays({ workingDays, functionName });
    const weekendDays = ([1, 2, 3, 4, 5, 6, 7] as const).filter(
        (weekday) => !open.includes(weekday),
    );
    const ranges = readBusinessHours({
        functionName,
        businessHours: businessHours ?? defaultWorkingHours,
    });
    const zone = resolveTimeZone({ functionName, timeZone });
    const holidayDays = new Set(
        readConfiguredHolidays({
            holidays,
            timeZone: zone,
            functionName,
        }).map((holiday) => holiday.day),
    );

    return {
        weekendDays,
        ranges,
        timeZone: zone,
        clock: createDayClock({ timeZone: zone }),
        holidayDays,
        closedWorkingDays: [...holidayDays]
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
 * @param amount - Business days to move. Negative moves backward.
 * @returns The instant, or `undefined` when it is outside the range of `Date`.
 * @throws {@link RangeError} When the calendar has no working weekday.
 */
export function addBusinessInstant({
    epochMilliseconds,
    amount,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    amount: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    if (amount === 0) return epochMilliseconds;

    throwIfCalendarNeverOpens({ calendar, functionName });
    const day = calendar.clock.dayOf({ epochMilliseconds });
    const target = businessDayAway({
        calendar,
        day,
        count: Math.abs(amount),
        direction: amount > 0 ? 1 : -1,
    });
    if (target === undefined) return undefined;

    return withinDateRange(
        calendar.clock.wallTime({
            day: target,
            time: readDateParts({
                epochMilliseconds,
                timeZone: calendar.timeZone,
            }),
        }),
    );
}

/**
 * Start of the next or previous business day.
 *
 * @param direction - `1` moves forward and `-1` moves backward.
 * @returns The instant, or `undefined` when it is outside the range of `Date`.
 * @throws {@link RangeError} When the calendar has no working weekday.
 */
export function adjacentBusinessDayStart({
    epochMilliseconds,
    direction,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    direction: 1 | -1;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    throwIfCalendarNeverOpens({ calendar, functionName });
    const target = businessDayAway({
        calendar,
        day: calendar.clock.dayOf({ epochMilliseconds }),
        count: 1,
        direction,
    });

    return target === undefined
        ? undefined
        : withinDateRange(calendar.clock.startOf({ day: target }));
}

/**
 * Business days in `[earlier, later)` by calendar day.
 *
 * @returns The signed count. The calendar day of `later` is excluded.
 * @throws {@link RangeError} When the calendar has no working weekday.
 */
export function businessDaysBetween({
    laterEpoch,
    earlierEpoch,
    calendar,
    functionName,
}: {
    functionName: string;
    laterEpoch: number;
    earlierEpoch: number;
    calendar: ResolvedBusinessCalendarType;
}): number {
    throwIfCalendarNeverOpens({ calendar, functionName });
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
            starts.push(calendar.clock.startOf({ day }));
        }
    }

    return starts;
}

/**
 * Moves by working time only.
 *
 * @param milliseconds - Signed working time. Calendar units are rejected by the caller.
 * @returns The instant, or `undefined` when it is outside the range of `Date`.
 * @throws {@link RangeError} When the calendar has no working weekday, or the move needs more than 3660 working days.
 */
export function addBusinessMilliseconds({
    epochMilliseconds,
    milliseconds,
    calendar,
    functionName,
}: {
    epochMilliseconds: number;
    milliseconds: number;
    calendar: ResolvedBusinessCalendarType;
    functionName: string;
}): number | undefined {
    if (milliseconds === 0) return epochMilliseconds;

    throwIfCalendarNeverOpens({ calendar, functionName });
    if (
        Math.abs(milliseconds) / longestWorkingDay(calendar) >
        maximumWorkingDays
    ) {
        throw workingDayLimitError(functionName);
    }

    const timeline = businessTimeline({ calendar });
    const forward = milliseconds > 0;
    let remaining = Math.abs(milliseconds);
    let cursor = epochMilliseconds;
    for (;;) {
        const span = forward
            ? timeline.spanFrom({ epochMilliseconds: cursor })
            : timeline.spanBefore({ epochMilliseconds: cursor });
        if (span === undefined) throw workingDayLimitError(functionName);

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
 * @returns Signed hours. A fraction is a partial hour.
 * @throws {@link RangeError} When the calendar has no working weekday, or the span holds more than 3660 working days.
 */
export function businessHoursBetween({
    laterEpoch,
    earlierEpoch,
    calendar,
    functionName,
}: {
    functionName: string;
    laterEpoch: number;
    earlierEpoch: number;
    calendar: ResolvedBusinessCalendarType;
}): number {
    const sign = laterEpoch >= earlierEpoch ? 1 : -1;
    const start = Math.min(laterEpoch, earlierEpoch);
    const end = Math.max(laterEpoch, earlierEpoch);
    if (start === end) return 0;

    throwIfCalendarNeverOpens({ calendar, functionName });
    const first = calendar.clock.dayOf({ epochMilliseconds: start });
    const last = calendar.clock.dayOf({ epochMilliseconds: end });
    if (
        businessDayCount({ calendar, from: first, to: last + 1 }) >
        maximumWorkingDays
    ) {
        throw workingDayLimitError(functionName);
    }

    const timeline = businessTimeline({ calendar });
    let cursor = start;
    let total = 0;
    while (cursor < end) {
        const span = timeline.spanFrom({ epochMilliseconds: cursor });
        if (span === undefined) throw workingDayLimitError(functionName);
        if (span.start >= end) break;

        total += Math.min(span.end, end) - span.start;
        cursor = span.end;
    }

    return (sign * total) / 3_600_000;
}

/**
 * The instant itself when it is open, otherwise the next opening.
 *
 * @returns The instant, or `undefined` when it is outside the range of `Date`.
 * @throws {@link RangeError} When the calendar has no working weekday, or no opening follows within 3660 working days.
 */
export function nextBusinessOpening({
    epochMilliseconds,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    throwIfCalendarNeverOpens({ calendar, functionName });
    const span = businessTimeline({ calendar }).spanFrom({
        epochMilliseconds,
    });
    if (span === undefined) throw workingDayLimitError(functionName);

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

function isBusinessDay({
    calendar,
    day,
}: {
    calendar: ResolvedBusinessCalendarType;
    day: number;
}): boolean {
    return (
        !calendar.weekendDays.includes(weekdayOfDay(day)) &&
        !calendar.holidayDays.has(day)
    );
}

/** The most working milliseconds one business day can hold, with a clock change. */
function longestWorkingDay(calendar: ResolvedBusinessCalendarType): number {
    const day = MILLISECONDS_PER_DAY + 3_600_000;
    if (calendar.ranges.length === 0) return day;

    const milliseconds = (time: TimeOfDayType): number =>
        ((time.hour * 60 + time.minute) * 60 + time.second) * 1_000 +
        time.millisecond;

    return Math.min(
        day,
        3_600_000 +
            calendar.ranges.reduce(
                (total, range) =>
                    total +
                    (range.overnight
                        ? MILLISECONDS_PER_DAY -
                          milliseconds(range.start) +
                          milliseconds(range.end)
                        : milliseconds(range.end) - milliseconds(range.start)),
                0,
            ),
    );
}

/** The open time of a calendar: working windows on business days. */
function businessTimeline({
    calendar,
}: {
    calendar: ResolvedBusinessCalendarType;
}): OpenTimelineType {
    const { clock, ranges } = calendar;

    return createOpenTimeline({
        clock,
        maximumDays: maximumWorkingDays,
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

    return businessDayAway({ calendar, day, count: 1, direction }) ?? day;
}

/**
 * The business day `count` business days after, or before, a day.
 *
 * It counts business days with whole weeks and a search over the holidays,
 * so a distant answer costs no more than a near one.
 *
 * @returns The day, or `undefined` when it is outside the range of `Date`.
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
}): number | undefined {
    const weeks = Math.ceil(count / (7 - calendar.weekendDays.length));
    if ((weeks - 1) * 7 > 2 * maximumDayNumber) return undefined;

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

    const target = day + direction * low;
    return Math.abs(target) > maximumDayNumber ? undefined : target;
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
    if (to <= from) return 0;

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

/** @param sorted - Ascending numbers. */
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

function throwIfCalendarNeverOpens({
    calendar,
    functionName,
}: {
    calendar: ResolvedBusinessCalendarType;
    functionName: string;
}): void {
    if (calendar.weekendDays.length === 7) {
        throw new RangeError(
            `${functionName}: expected "workingDays" to contain a working day, but received none.`,
        );
    }
}

function workingDayLimitError(functionName: string): RangeError {
    return new RangeError(
        `${functionName}: expected the move to end within ${String(maximumWorkingDays)} working days of the start, but it does not.`,
    );
}

/** @returns The time, or `undefined` when it is outside the range of `Date`. */
function withinDateRange(epochMilliseconds: number): number | undefined {
    return Number.isFinite(epochMilliseconds) &&
        Math.abs(epochMilliseconds) <= 8.64e15
        ? epochMilliseconds
        : undefined;
}
