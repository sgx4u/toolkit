import type { BusinessCalendarType } from "../types/business.type.js";
import type { ConfiguredHolidayType } from "../types/configured-holiday.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    TimeOfDayType,
    TimeRangeType,
    WeekdayType,
} from "../types/time.type.js";
import { compareTimesOfDay } from "../compare-times-of-day/compare-times-of-day.js";
import { isTimeOfDayInRange } from "../is-time-of-day-in-range/is-time-of-day-in-range.js";
import { parseTimeOfDay } from "../parse-time-of-day/parse-time-of-day.js";
import {
    addDurationToInstant,
    adjacentDayStart,
    startOfInstant,
} from "./arithmetic.util.js";
import {
    assertBusinessHours,
    assertWorkingDays,
} from "./business-config.util.js";
import { resolveDateInput } from "./date-input.util.js";
import { isDateValue } from "./date-value.util.js";
import { typeError } from "./error.util.js";
import { readDateParts, resolveTimeZone } from "./time-zone.util.js";
import { instantOfWallTimeOnDay } from "./wall-time.util.js";

const defaultWorkingDays: readonly WeekdayType[] = [1, 2, 3, 4, 5];
const defaultWorkingHours: readonly TimeRangeType[] = [
    { start: "09:00", end: "17:00" },
];
const maximumClosedDays = 3_660;

/** A business calendar with its defaults filled in. */
export type ResolvedBusinessCalendarType = {
    weekendDays: readonly WeekdayType[];
    holidays: readonly (ConfiguredHolidayType | DateInputType)[];
    workingHours: readonly TimeRangeType[];
    timeZone: string;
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
    const resolvedWorkingDays =
        workingDays === undefined
            ? defaultWorkingDays
            : assertWorkingDays({ workingDays, functionName });

    return {
        weekendDays: weekendFromWorkingDays(resolvedWorkingDays),
        holidays: holidays ?? [],
        workingHours: assertBusinessHours({
            functionName,
            businessHours: businessHours ?? defaultWorkingHours,
        }),
        timeZone: resolveTimeZone({ functionName, timeZone }),
    };
}

/**
 * Moves a whole number of business days, keeping the time of day.
 *
 * Zero returns the same instant. Otherwise each step moves one calendar
 * day. A start on a non-business day does not count; the first counted
 * step is the next business day in that direction.
 *
 * @param amount - Business days to move. Negative moves backward.
 * @throws {@link RangeError} When 3660 consecutive days have no business day.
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
}): number {
    if (amount === 0) return epochMilliseconds;

    throwIfCalendarNeverOpens({ calendar, functionName });
    const direction = amount > 0 ? 1 : -1;
    let remaining = Math.abs(amount);
    let cursor = epochMilliseconds;
    let closedRun = 0;
    while (remaining > 0) {
        cursor = addDurationToInstant({
            functionName: functionName,
            epochMilliseconds: cursor,
            duration: { days: direction },
            timeZone: calendar.timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
        if (
            isBusinessInstant({
                epochMilliseconds: cursor,
                calendar,
                functionName,
            })
        ) {
            remaining -= 1;
            closedRun = 0;
            continue;
        }
        closedRun += 1;
        if (closedRun > maximumClosedDays) {
            throw new RangeError(
                `${functionName}: expected "calendar" to contain a business day, but received 3660 consecutive non-business days.`,
            );
        }
    }

    return cursor;
}

/**
 * Start of the next or previous business day.
 *
 * @param direction - `1` moves forward and `-1` moves backward.
 * @throws {@link RangeError} When 3660 consecutive days have no business day.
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
}): number {
    throwIfCalendarNeverOpens({ calendar, functionName });
    let cursor = startOfInstant({
        functionName: functionName,
        epochMilliseconds,
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    let closedRun = 0;
    while (closedRun <= maximumClosedDays) {
        cursor = adjacentDayStart({
            functionName: functionName,
            dayStart: cursor,
            direction: direction,
            timeZone: calendar.timeZone,
        });
        if (
            isBusinessInstant({
                epochMilliseconds: cursor,
                calendar,
                functionName,
            })
        ) {
            return cursor;
        }
        closedRun += 1;
    }

    throw closedCalendarError(functionName);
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
    functionName,
}: {
    functionName: string;
    laterEpoch: number;
    earlierEpoch: number;
    calendar: ResolvedBusinessCalendarType;
}): number {
    const sign = laterEpoch >= earlierEpoch ? 1 : -1;
    const start = startOfInstant({
        functionName: functionName,
        epochMilliseconds: Math.min(laterEpoch, earlierEpoch),
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    const end = startOfInstant({
        functionName: functionName,
        epochMilliseconds: Math.max(laterEpoch, earlierEpoch),
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    let cursor = start;
    let count = 0;
    let closedRun = 0;
    while (cursor < end) {
        if (
            isBusinessInstant({
                epochMilliseconds: cursor,
                calendar,
                functionName,
            })
        ) {
            count += 1;
            closedRun = 0;
        } else {
            closedRun += 1;
            if (closedRun > maximumClosedDays) {
                throw closedCalendarError(functionName);
            }
        }
        cursor = adjacentDayStart({
            functionName: functionName,
            dayStart: cursor,
            direction: 1,
            timeZone: calendar.timeZone,
        });
    }

    return sign * count;
}

/**
 * Moves by working time only.
 *
 * @param milliseconds - Signed working time. Calendar units are rejected by the caller.
 * @throws {@link RangeError} When 3660 consecutive days have no business day.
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
}): number {
    if (milliseconds === 0) return epochMilliseconds;
    if (milliseconds > 0) {
        return moveForwardThroughBusinessHours({
            functionName,
            epochMilliseconds,
            milliseconds,
            calendar,
        });
    }

    return moveBackwardThroughBusinessHours({
        functionName,
        epochMilliseconds,
        milliseconds: -milliseconds,
        calendar,
    });
}

/**
 * Working hours between two instants.
 *
 * @returns Signed hours. A fraction is a partial hour.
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
    let cursor = start;
    let total = 0;
    let steps = 0;
    while (cursor < end) {
        const opening = nextBusinessOpening({
            functionName: functionName,
            epochMilliseconds: cursor,
            calendar,
        });
        if (opening >= end) {
            break;
        }

        const segment = workingSegment({
            functionName,
            epochMilliseconds: opening,
            calendar,
        }) as { start: number; end: number };
        const pieceEnd = Math.min(segment.end, end);
        total += pieceEnd - opening;
        cursor = segment.end;
        steps += 1;
        if (steps > maximumClosedDays) {
            throw closedCalendarError(functionName);
        }
    }

    return (sign * total) / 3_600_000;
}

/**
 * Weekend days are the ISO weekdays that are not working days.
 *
 * @returns The closed weekdays, from Monday through Sunday.
 */
function weekendFromWorkingDays(
    workingDays: readonly WeekdayType[],
): WeekdayType[] {
    const weekend: WeekdayType[] = [];
    for (const day of [1, 2, 3, 4, 5, 6, 7] as const) {
        if (!workingDays.includes(day)) {
            weekend.push(day);
        }
    }

    return weekend;
}

/** @param milliseconds - Positive working time. */
function moveForwardThroughBusinessHours({
    epochMilliseconds,
    milliseconds,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    milliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): number {
    let remaining = milliseconds;
    let cursor = nextBusinessOpening({
        functionName: functionName,
        epochMilliseconds,
        calendar,
    });
    let steps = 0;
    for (;;) {
        const segment = workingSegment({
            functionName,
            epochMilliseconds: cursor,
            calendar,
        }) as { start: number; end: number };
        const available = segment.end - cursor;
        if (remaining <= available) return cursor + remaining;

        remaining -= available;
        cursor = nextBusinessOpening({
            functionName: functionName,
            epochMilliseconds: segment.end,
            calendar,
        });
        steps += 1;
        if (steps > maximumClosedDays) {
            throw closedCalendarError(functionName);
        }
    }
}

/** @param milliseconds - Positive working time to move backward. */
function moveBackwardThroughBusinessHours({
    epochMilliseconds,
    milliseconds,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    milliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): number {
    let remaining = milliseconds;
    let cursor = epochMilliseconds;
    let steps = 0;
    for (;;) {
        const segment = workingSegment({
            epochMilliseconds: cursor,
            calendar,
            functionName,
        });
        if (segment !== undefined && cursor > segment.start) {
            const available = cursor - segment.start;
            if (remaining <= available) return cursor - remaining;

            remaining -= available;
            cursor = segment.start;
            continue;
        }

        const previous = previousWorkingSegment({
            functionName,
            epochMilliseconds: cursor,
            calendar,
        });
        const available = previous.end - previous.start;
        if (remaining <= available) return previous.end - remaining;

        remaining -= available;
        cursor = previous.start;
        steps += 1;
        if (steps > maximumClosedDays) {
            throw closedCalendarError(functionName);
        }
    }
}

/**
 * The instant itself when it is open, otherwise the next opening.
 *
 * @throws {@link RangeError} When 3660 consecutive days have no business day.
 */
export function nextBusinessOpening({
    epochMilliseconds,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): number {
    throwIfCalendarNeverOpens({ calendar, functionName });
    if (isInsideWorkingHours({ epochMilliseconds, calendar, functionName })) {
        return epochMilliseconds;
    }

    let day = startOfInstant({
        functionName: functionName,
        epochMilliseconds,
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    for (let step = 0; step <= maximumClosedDays; step += 1) {
        if (
            isBusinessInstant({
                epochMilliseconds: day,
                calendar,
                functionName,
            })
        ) {
            const opening = earliestOpeningOnOrAfter({
                functionName: functionName,
                dayStart: day,
                earliest: epochMilliseconds,
                calendar,
            });
            if (opening !== undefined) return opening;
        }
        day = adjacentDayStart({
            functionName: functionName,
            dayStart: day,
            direction: 1,
            timeZone: calendar.timeZone,
        });
    }

    throw closedCalendarError(functionName);
}

/**
 * The latest working segment that ends at or before an instant.
 *
 * @param epochMilliseconds - The exclusive upper bound.
 * @throws {@link RangeError} When no earlier business day exists within the guard.
 */
function previousWorkingSegment({
    epochMilliseconds,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): { start: number; end: number } {
    throwIfCalendarNeverOpens({ calendar, functionName });
    let day = startOfInstant({
        functionName: functionName,
        epochMilliseconds,
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    for (let step = 0; step <= maximumClosedDays; step += 1) {
        const segments = segmentsTouchingDay({
            dayStart: day,
            calendar,
            functionName,
        });
        let best: { start: number; end: number } | undefined;
        for (const segment of segments) {
            if (
                segment.end <= epochMilliseconds &&
                segment.start < epochMilliseconds
            ) {
                if (best === undefined || segment.end > best.end) {
                    best = segment;
                }
            }
        }

        if (best !== undefined) return best;

        day = adjacentDayStart({
            functionName: functionName,
            dayStart: day,
            direction: -1,
            timeZone: calendar.timeZone,
        });
    }

    throw closedCalendarError(functionName);
}

/**
 * A calendar whose every weekday is closed never contains a business day.
 *
 * A search for one would walk the 3660-day safety cap and throw this
 * same error at the end.
 */
function throwIfCalendarNeverOpens({
    calendar,
    functionName,
}: {
    calendar: ResolvedBusinessCalendarType;
    functionName: string;
}): void {
    if (calendar.weekendDays.length === 7) {
        throw closedCalendarError(functionName);
    }
}

function closedCalendarError(functionName: string): RangeError {
    return new RangeError(
        `${functionName}: expected "calendar" to contain a business day, but received 3660 consecutive non-business days.`,
    );
}

/**
 * Whether an instant is inside working hours on a business day.
 *
 * An empty `workingHours` list means the whole business day counts.
 */
export function isInsideWorkingHours({
    epochMilliseconds,
    calendar,
    functionName,
}: {
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
    functionName: string;
}): boolean {
    return (
        workingSegment({ epochMilliseconds, calendar, functionName }) !==
        undefined
    );
}

/**
 * The working segment that contains an instant, if it is open.
 *
 * @returns The segment, or `undefined` when the instant is closed.
 */
function workingSegment({
    epochMilliseconds,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): { start: number; end: number } | undefined {
    const day = startOfInstant({
        functionName: functionName,
        epochMilliseconds,
        unit: "day",
        timeZone: calendar.timeZone,
        weekStartsOn: 1,
    });
    const nextDay = adjacentDayStart({
        functionName: functionName,
        dayStart: day,
        direction: 1,
        timeZone: calendar.timeZone,
    });
    if (calendar.workingHours.length === 0) {
        return isBusinessInstant({ epochMilliseconds, calendar, functionName })
            ? segmentContainingInstant({
                  epochMilliseconds,
                  start: day,
                  end: nextDay,
              })
            : undefined;
    }

    const time = timeOn({ epochMilliseconds, calendar });
    if (isBusinessInstant({ epochMilliseconds, calendar, functionName })) {
        for (const range of readRanges(calendar)) {
            if (!range.overnight && containsDaytime({ time, range })) {
                const segment = segmentContainingInstant({
                    epochMilliseconds,
                    start: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart: day,
                        time: range.start,
                        timeZone: calendar.timeZone,
                    }),
                    end: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart: day,
                        time: range.end,
                        timeZone: calendar.timeZone,
                    }),
                });
                if (segment !== undefined) return segment;
            }

            if (
                range.overnight &&
                compareTimesOfDay({ first: time, second: range.start })! >= 0
            ) {
                const segment = segmentContainingInstant({
                    epochMilliseconds,
                    start: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart: day,
                        time: range.start,
                        timeZone: calendar.timeZone,
                    }),
                    end: nextDay,
                });
                if (segment !== undefined) return segment;
            }
        }
    }

    const previousDay = adjacentDayStart({
        functionName: functionName,
        dayStart: day,
        direction: -1,
        timeZone: calendar.timeZone,
    });
    if (
        isBusinessInstant({
            epochMilliseconds: previousDay,
            calendar,
            functionName,
        })
    ) {
        for (const range of readRanges(calendar)) {
            if (
                range.overnight &&
                compareTimesOfDay({ first: time, second: range.end })! < 0
            ) {
                const segment = segmentContainingInstant({
                    epochMilliseconds,
                    start: day,
                    end: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart: day,
                        time: range.end,
                        timeZone: calendar.timeZone,
                    }),
                });
                if (segment !== undefined) return segment;
            }
        }
    }

    return undefined;
}

/** @param earliest - Openings before this instant are ignored. */
function earliestOpeningOnOrAfter({
    dayStart,
    earliest,
    calendar,
    functionName,
}: {
    functionName: string;
    dayStart: number;
    earliest: number;
    calendar: ResolvedBusinessCalendarType;
}): number | undefined {
    if (calendar.workingHours.length === 0) return dayStart;

    let earliestOpening: number | undefined;
    for (const range of readRanges(calendar)) {
        const opening = instantOfWallTimeOnDay({
            functionName: functionName,
            dayStart,
            time: range.start,
            timeZone: calendar.timeZone,
        });
        if (
            opening >= earliest &&
            !isEmptyRange({
                functionName: functionName,
                dayStart,
                range,
                opening,
                calendar,
            }) &&
            (earliestOpening === undefined || opening < earliestOpening)
        ) {
            earliestOpening = opening;
        }
    }

    return earliestOpening;
}

function timeOn({
    epochMilliseconds,
    calendar,
}: {
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): TimeOfDayType {
    const parts = readDateParts({
        epochMilliseconds,
        timeZone: calendar.timeZone,
    });

    return {
        hour: parts.hour,
        minute: parts.minute,
        second: parts.second,
        millisecond: parts.millisecond,
    };
}

/**
 * A repeated wall time is its earlier instant, so the later copy of that
 * clock time is outside the segment even when the clock reading matches.
 */
function segmentContainingInstant({
    epochMilliseconds,
    start,
    end,
}: {
    epochMilliseconds: number;
    start: number;
    end: number;
}): { start: number; end: number } | undefined {
    if (epochMilliseconds < start || epochMilliseconds >= end) return undefined;

    return { start, end };
}

function containsDaytime({
    time,
    range,
}: {
    time: TimeOfDayType;
    range: ParsedWorkingRangeType;
}): boolean {
    return isTimeOfDayInRange({
        time,
        range: { start: range.start, end: range.end },
    });
}

/**
 * Working segments that occur on a calendar day, including a previous
 * overnight range that ends this morning.
 */
function segmentsTouchingDay({
    dayStart,
    calendar,
    functionName,
}: {
    functionName: string;
    dayStart: number;
    calendar: ResolvedBusinessCalendarType;
}): { start: number; end: number }[] {
    const nextDay = adjacentDayStart({
        functionName: functionName,
        dayStart: dayStart,
        direction: 1,
        timeZone: calendar.timeZone,
    });
    const segments: { start: number; end: number }[] = [];
    if (calendar.workingHours.length === 0) {
        if (
            isBusinessInstant({
                epochMilliseconds: dayStart,
                calendar,
                functionName,
            })
        ) {
            segments.push({ start: dayStart, end: nextDay });
        }

        return segments;
    }

    if (
        isBusinessInstant({
            epochMilliseconds: dayStart,
            calendar,
            functionName,
        })
    ) {
        for (const range of readRanges(calendar)) {
            if (range.overnight) {
                segments.push({
                    start: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart,
                        time: range.start,
                        timeZone: calendar.timeZone,
                    }),
                    end: nextDay,
                });
            } else {
                segments.push({
                    start: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart,
                        time: range.start,
                        timeZone: calendar.timeZone,
                    }),
                    end: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart,
                        time: range.end,
                        timeZone: calendar.timeZone,
                    }),
                });
            }
        }
    }

    const previousDay = adjacentDayStart({
        functionName: functionName,
        dayStart: dayStart,
        direction: -1,
        timeZone: calendar.timeZone,
    });
    if (
        isBusinessInstant({
            epochMilliseconds: previousDay,
            calendar,
            functionName,
        })
    ) {
        for (const range of readRanges(calendar)) {
            if (range.overnight) {
                segments.push({
                    start: dayStart,
                    end: instantOfWallTimeOnDay({
                        functionName: functionName,
                        dayStart,
                        time: range.end,
                        timeZone: calendar.timeZone,
                    }),
                });
            }
        }
    }

    return segments;
}

function readRanges(
    calendar: ResolvedBusinessCalendarType,
): ParsedWorkingRangeType[] {
    return calendar.workingHours.map((range) => {
        const start = parseTimeOfDay(
            typeof range.start === "string"
                ? range.start
                : formatBound(range.start),
        ) as TimeOfDayType;
        const end = parseTimeOfDay(
            typeof range.end === "string" ? range.end : formatBound(range.end),
        ) as TimeOfDayType;

        return {
            start,
            end,
            overnight: compareTimesOfDay({ first: end, second: start })! <= 0,
        };
    });
}

/** Whether a calendar day is a business day. */
export function isBusinessInstant({
    epochMilliseconds,
    calendar,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    calendar: ResolvedBusinessCalendarType;
}): boolean {
    const parts = readDateParts({
        epochMilliseconds,
        timeZone: calendar.timeZone,
    });
    if (calendar.weekendDays.includes(parts.weekday)) return false;

    return !matchesHoliday({ parts, calendar, functionName });
}

/** A working window with its bounds parsed. */
type ParsedWorkingRangeType = {
    start: TimeOfDayType;
    end: TimeOfDayType;
    overnight: boolean;
};

function matchesHoliday({
    parts,
    calendar,
    functionName,
}: {
    functionName: string;
    parts: { year: number; month: number; day: number };
    calendar: ResolvedBusinessCalendarType;
}): boolean {
    const holidays = calendar.holidays;
    if (!Array.isArray(holidays)) {
        throw typeError({
            functionName,
            argumentName: "holidays",
            requirement: "an array of { date, name? }",
            value: holidays,
        });
    }

    for (const holiday of holidays) {
        const holidayParts = readDateParts({
            epochMilliseconds: resolveDateInput({
                functionName,
                value: holidayDate(holiday),
                argumentName: "holidays",
                timeZone: calendar.timeZone,
            }).getTime(),
            timeZone: calendar.timeZone,
        });
        if (
            holidayParts.year === parts.year &&
            holidayParts.month === parts.month &&
            holidayParts.day === parts.day
        ) {
            return true;
        }
    }

    return false;
}

function holidayDate(
    holiday: ConfiguredHolidayType | DateInputType,
): DateInputType {
    if (
        isDateValue(holiday) ||
        typeof holiday === "string" ||
        typeof holiday === "number"
    ) {
        return holiday;
    }

    return holiday.date;
}

/** Whether a daylight-saving gap removes every instant of a same-day window. */
function isEmptyRange({
    dayStart,
    range,
    opening,
    calendar,
    functionName,
}: {
    functionName: string;
    dayStart: number;
    range: ParsedWorkingRangeType;
    opening: number;
    calendar: ResolvedBusinessCalendarType;
}): boolean {
    return (
        !range.overnight &&
        instantOfWallTimeOnDay({
            functionName: functionName,
            dayStart,
            time: range.end,
            timeZone: calendar.timeZone,
        }) <= opening
    );
}

function formatBound(time: TimeOfDayType): string {
    return `${pad(time.hour)}:${pad(time.minute)}:${pad(time.second)}.${String(time.millisecond).padStart(3, "0")}`;
}

/**
 * @param value - A number from 0 to 59.
 * @returns Two digits.
 */
function pad(value: number): string {
    return String(value).padStart(2, "0");
}
