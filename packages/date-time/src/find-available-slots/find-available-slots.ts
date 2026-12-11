import type { IntervalType } from "../types/interval.type.js";
import type { TimeOfDayType, TimeRangeType } from "../types/time.type.js";
import { doIntervalsOverlap } from "../do-intervals-overlap/do-intervals-overlap.js";
import { parseTimeOfDay } from "../parse-time-of-day/parse-time-of-day.js";
import { addDurationToInstant } from "../utils/arithmetic.util.js";
import { readDuration } from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { isIntervalValue, mergeIntervalList } from "../utils/interval.util.js";
import {
    instantFromWallTime,
    readDateParts,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { FindAvailableSlotsArgumentsType } from "./find-available-slots.type.js";

const maximumSlotCount = 100_000;

/**
 * Finds free slots of a fixed length inside a window.
 *
 * Busy intervals are merged. Each slot starts at `within.start` plus a
 * multiple of `step` and must fit entirely in free time. `dailyWindow`
 * keeps only slots that stay inside that clock range.
 *
 * @returns The free slots, oldest first, or `undefined` when input is not usable.
 * @throws {@link RangeError} When the step does not move forward or the result would exceed 100000 slots, or `timeZone` is unusable.
 * @example
 * findAvailableSlots({
 *   busy: [{ start: new Date(10), end: new Date(20) }],
 *   within: { start: new Date(0), end: new Date(40) },
 *   slotDuration: { milliseconds: 10 },
 *   timeZone: "UTC",
 * })?.length; // 3
 */
export function findAvailableSlots({
    busy,
    within,
    slotDuration,
    step,
    dailyWindow,
    timeZone,
}: FindAvailableSlotsArgumentsType): IntervalType[] | undefined {
    if (!Array.isArray(busy)) return undefined;
    if (!isIntervalValue(within)) return undefined;

    const checkedSlotDuration = readDuration(slotDuration);
    if (checkedSlotDuration === undefined) return undefined;

    const checkedStep = readDuration(step ?? slotDuration);
    if (checkedStep === undefined) return undefined;

    const zone = resolveTimeZone({
        functionName: "findAvailableSlots",
        timeZone,
    });
    const window =
        dailyWindow === undefined ? undefined : readWindow(dailyWindow);
    if (dailyWindow !== undefined && window === undefined) return undefined;

    const merged = mergeIntervalList({
        functionName: "findAvailableSlots",
        intervals: busy,
        mergeTouching: true,
    });
    const slots: IntervalType[] = [];
    let cursor = within.start.getTime();
    const end = within.end.getTime();
    while (cursor < end) {
        const slotEndTime = Math.trunc(
            addDurationToInstant({
                functionName: "findAvailableSlots",
                epochMilliseconds: cursor,
                duration: checkedSlotDuration,
                timeZone: zone,
                disambiguation: "compatible",
                overflow: "constrain",
            }),
        );
        if (slotEndTime <= cursor) {
            throw rangeError({
                functionName: "findAvailableSlots",
                argumentName: "slotDuration",
                requirement: "a duration that moves time forward",
                value: slotDuration,
            });
        }

        if (
            slotEndTime <= end &&
            isFree({ start: cursor, end: slotEndTime, busy: merged }) &&
            fitsWindow({
                start: cursor,
                end: slotEndTime,
                window,
                timeZone: zone,
            })
        ) {
            slots.push({ start: new Date(cursor), end: new Date(slotEndTime) });
            if (slots.length > maximumSlotCount) {
                throw rangeError({
                    functionName: "findAvailableSlots",
                    argumentName: "within",
                    requirement: "at most 100000 slots",
                    value: within,
                });
            }
        }

        const next = Math.trunc(
            addDurationToInstant({
                functionName: "findAvailableSlots",
                epochMilliseconds: cursor,
                duration: checkedStep,
                timeZone: zone,
                disambiguation: "compatible",
                overflow: "constrain",
            }),
        );
        if (next <= cursor) {
            throw rangeError({
                functionName: "findAvailableSlots",
                argumentName: "step",
                requirement: "a duration that moves time forward",
                value: step,
            });
        }
        cursor = next;
    }

    return slots;
}

/** @returns `true` when the slot does not overlap any busy interval. */
function isFree({
    start,
    end,
    busy,
}: {
    start: number;
    end: number;
    busy: readonly IntervalType[];
}): boolean {
    const slot = { start: new Date(start), end: new Date(end) };
    return !busy.some(
        (interval) =>
            doIntervalsOverlap({ first: slot, second: interval }) === true,
    );
}

/**
 * @param window - The daily window, or `undefined` when every hour is allowed.
 */
function fitsWindow({
    start,
    end,
    window,
    timeZone,
}: {
    start: number;
    end: number;
    window: { start: TimeOfDayType; end: TimeOfDayType } | undefined;
    timeZone: string;
}): boolean {
    if (window === undefined) return true;

    const startParts = readDateParts({ epochMilliseconds: start, timeZone });
    const endParts = readDateParts({ epochMilliseconds: end, timeZone });
    const startTime = clock(startParts);
    const endTime = clock(endParts);
    const windowStart = clock(window.start);
    const windowEnd = clock(window.end);
    const sameDay =
        startParts.year === endParts.year &&
        startParts.month === endParts.month &&
        startParts.day === endParts.day;
    if (windowEnd > windowStart) {
        if (!sameDay) return false;

        const windowStartInstant = instantFromWallTime({
            functionName: "findAvailableSlots",
            parts: {
                year: startParts.year,
                month: startParts.month,
                day: startParts.day,
                hour: window.start.hour,
                minute: window.start.minute,
                second: window.start.second,
                millisecond: window.start.millisecond,
            },
            timeZone,
            disambiguation: "compatible",
        });
        const windowEndInstant = instantFromWallTime({
            functionName: "findAvailableSlots",
            parts: {
                year: startParts.year,
                month: startParts.month,
                day: startParts.day,
                hour: window.end.hour,
                minute: window.end.minute,
                second: window.end.second,
                millisecond: window.end.millisecond,
            },
            timeZone,
            disambiguation: "compatible",
        });

        return (
            windowStartInstant < windowEndInstant &&
            start >= windowStartInstant &&
            end <= windowEndInstant
        );
    }

    const startsInside = startTime >= windowStart || startTime < windowEnd;
    const endsInside = endTime >= windowStart || endTime <= windowEnd;
    return startsInside && endsInside;
}

/** @returns Milliseconds since midnight for a clock reading. */
function clock(parts: {
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
}): number {
    return (
        ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1_000 +
        parts.millisecond
    );
}

function readWindow(
    range: TimeRangeType,
): { start: TimeOfDayType; end: TimeOfDayType } | undefined {
    const start = parseTimeOfDay(
        typeof range.start === "string"
            ? range.start
            : formatBound(range.start),
    );
    const end = parseTimeOfDay(
        typeof range.end === "string" ? range.end : formatBound(range.end),
    );
    if (start === undefined || end === undefined) return undefined;

    return { start, end };
}

function formatBound(time: TimeOfDayType): string {
    return `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}:${String(time.second).padStart(2, "0")}.${String(time.millisecond).padStart(3, "0")}`;
}
