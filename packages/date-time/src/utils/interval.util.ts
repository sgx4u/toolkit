import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type { IntervalType } from "../types/interval.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { DayClockType } from "./civil-day.util.js";
import { readDateInput, resolveDateInput } from "./date-input.util.js";
import { clockMilliseconds, hasCalendarUnits } from "./duration.util.js";
import { rangeError, typeError } from "./error.util.js";
import {
    addGregorianMonths,
    gregorianDayNumber,
    readUTCParts,
} from "./gregorian.util.js";

/**
 * Whether a value is a valid half-open interval.
 *
 * @param timeZone - Zone for a date-only string. Omit it to use the system zone.
 * @returns `true` when both sides are real dates and end is not before start.
 */
export function isIntervalValue(
    value: unknown,
    timeZone?: string,
): value is IntervalType {
    return (
        readIntervalOrUndefined({
            functionName: "isIntervalValue",
            value,
            timeZone,
        }) !== undefined
    );
}

/**
 * The shared part of two intervals.
 *
 * @returns The overlap, or `undefined` when they do not overlap.
 */
export function intersectionOf({
    first,
    second,
}: {
    first: IntervalType;
    second: IntervalType;
}): IntervalType | undefined {
    const start = Math.max(first.start.getTime(), second.start.getTime());
    const end = Math.min(first.end.getTime(), second.end.getTime());
    if (end <= start) return undefined;

    return { start: new Date(start), end: new Date(end) };
}

/**
 * Whether two half-open intervals overlap.
 *
 * An empty interval covers nothing, so it never overlaps. With
 * `countTouchingAsOverlap`, an empty interval still touches the intervals
 * that share its instant.
 */
export function intervalsOverlap({
    first,
    second,
    countTouchingAsOverlap,
}: {
    first: IntervalType;
    second: IntervalType;
    countTouchingAsOverlap: boolean;
}): boolean {
    if (countTouchingAsOverlap) {
        return (
            first.start.getTime() <= second.end.getTime() &&
            second.start.getTime() <= first.end.getTime()
        );
    }

    return intersectionOf({ first, second }) !== undefined;
}

/**
 * Parts of `source` that are not covered by `removed`.
 *
 * @returns The remaining pieces, sorted, without empty intervals.
 */
export function subtractIntervalList({
    source,
    removed,
}: {
    source: IntervalType;
    removed: readonly IntervalType[];
}): IntervalType[] {
    const cuts = mergeIntervalList({ intervals: removed, mergeTouching: true });
    const pieces: IntervalType[] = [];
    let cursor = source.start.getTime();
    const end = source.end.getTime();
    for (const cut of cuts) {
        const cutStart = Math.min(
            Math.max(cut.start.getTime(), source.start.getTime()),
            end,
        );
        const cutEnd = Math.min(cut.end.getTime(), end);
        if (cutEnd <= cursor) {
            continue;
        }

        if (cutStart > cursor) {
            pieces.push({ start: new Date(cursor), end: new Date(cutStart) });
        }
        cursor = Math.max(cursor, cutEnd);
    }

    if (cursor < end) {
        pieces.push({ start: new Date(cursor), end: new Date(end) });
    }

    return pieces;
}

/**
 * Sorts intervals by start and joins overlaps. Empty intervals cover
 * nothing and are dropped.
 *
 * @param intervals - Valid intervals. The array and its dates are not changed.
 * @param mergeTouching - Whether `[a, b)` and `[b, c)` become one interval.
 */
export function mergeIntervalList({
    intervals,
    mergeTouching,
}: {
    intervals: readonly IntervalType[];
    mergeTouching: boolean;
}): IntervalType[] {
    const sorted = intervals
        .filter((interval) => interval.end.getTime() > interval.start.getTime())
        .map((interval) => ({ start: interval.start, end: interval.end }))
        .sort((left, right) => left.start.getTime() - right.start.getTime());
    const merged: IntervalType[] = [];
    for (const interval of sorted) {
        const last = merged[merged.length - 1];
        const joins =
            last !== undefined &&
            (mergeTouching
                ? interval.start.getTime() <= last.end.getTime()
                : interval.start.getTime() < last.end.getTime());
        if (last === undefined || !joins) {
            merged.push(interval);
        } else if (interval.end.getTime() > last.end.getTime()) {
            last.end = interval.end;
        }
    }

    return merged;
}

/**
 * Reads a list of intervals.
 *
 * @param timeZone - Zone for a date-only string. It must already be valid.
 * @returns New intervals in the same order, or `undefined` when any entry is not usable.
 */
export function readIntervalList({
    functionName,
    intervals,
    timeZone,
}: {
    functionName: string;
    intervals: readonly unknown[];
    timeZone?: string | undefined;
}): IntervalType[] | undefined {
    const read: IntervalType[] = [];
    for (const value of intervals) {
        const interval = readIntervalOrUndefined({
            functionName,
            value,
            timeZone,
        });
        if (interval === undefined) return undefined;

        read.push(interval);
    }

    return read;
}

/**
 * Checks an interval and returns new dates for both ends, without throwing
 * for bad data.
 *
 * @param timeZone - Zone for a date-only string. It must already be valid.
 * @returns A new interval with the same instants, or `undefined` when a side is not a real date or the end is before the start.
 */
export function readIntervalOrUndefined({
    functionName,
    value,
    timeZone,
}: {
    value: unknown;
    timeZone?: string | undefined;
    functionName: string;
}): IntervalType | undefined {
    if (value === null || typeof value !== "object") return undefined;

    const record = value as { start?: unknown; end?: unknown };
    const start = readDateInput({
        functionName,
        value: record.start,
        timeZone,
    });
    const end = readDateInput({ functionName, value: record.end, timeZone });
    if (start === undefined || end === undefined) return undefined;
    if (end.getTime() < start.getTime()) return undefined;

    return { start, end };
}

/**
 * Checks an interval and returns new dates for both ends.
 *
 * @param argumentName - The parameter name used in an error.
 * @param timeZone - Zone for a date-only string. Omit it to use the system zone.
 * @returns A new interval with the same instants.
 * @throws {@link TypeError} When `value` is not an object with start and end.
 * @throws {@link RangeError} When an end is before its start or a side is not a real date.
 */
export function readInterval({
    functionName,
    value,
    argumentName = "interval",
    timeZone,
}: {
    value: unknown;
    argumentName?: string | undefined;
    timeZone?: string | undefined;
    functionName: string;
}): IntervalType {
    if (value === null || typeof value !== "object") {
        throw typeError({
            functionName,

            argumentName,
            requirement: "an interval",
            value,
        });
    }

    const record = value as { start?: unknown; end?: unknown };
    const start = resolveDateInput({
        functionName,
        value: record.start,
        argumentName: `${argumentName}.start`,
        timeZone,
    });
    const end = resolveDateInput({
        functionName,
        value: record.end,
        argumentName: `${argumentName}.end`,
        timeZone,
    });
    if (end.getTime() < start.getTime()) {
        throw rangeError({
            functionName,

            argumentName,
            requirement: "an interval whose end is not before its start",
            value,
        });
    }

    return { start, end };
}

/**
 * Builds a function for the instant `count` steps after `start`.
 *
 * Counting from `start` means a month that is too short for the day does
 * not move later steps. A step of clock units is plain elapsed time. A
 * step with calendar units moves the calendar day first, keeps the wall
 * time of `start`, then adds the clock units, as `addDuration` does. A wall
 * time that a clock gap skips moves forward by the length of the gap.
 *
 * @param step - A valid duration.
 * @param clock - The zone's day clock. Only a step with calendar units uses it.
 * @returns A function from a step count to an instant. The instant is not checked against the range of `Date` and can be `NaN`.
 */
export function createStepper({
    functionName,
    start,
    step,
    clock,
}: {
    functionName: string;
    start: number;
    step: DurationType;
    clock: DayClockType;
}): (count: number) => number {
    const clockStep = clockMilliseconds(step);
    if (!hasCalendarUnits(step)) {
        return (count) => Math.round(start + count * clockStep);
    }

    const local = clock.localOf({ epochMilliseconds: start });
    const date = readUTCParts(local.day * MILLISECONDS_PER_DAY);
    const months = (step.years ?? 0) * 12 + (step.months ?? 0);
    const days = (step.weeks ?? 0) * 7 + (step.days ?? 0);
    return (count) =>
        Math.round(
            clock.wall({
                day:
                    (months === 0
                        ? local.day
                        : gregorianDayNumber(
                              addGregorianMonths({
                                  functionName,
                                  ...date,
                                  monthCount: months * count,
                                  overflow: "constrain",
                              }),
                          )) +
                    days * count,
                millisecondOfDay: local.millisecondOfDay,
                shiftSkipped: true,
            }) +
                count * clockStep,
        );
}
