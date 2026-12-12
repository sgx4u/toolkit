import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type { DurationType } from "../types/duration.type.js";
import type { IntervalType } from "../types/interval.type.js";
import type { TimeRangeType } from "../types/time.type.js";
import { readTimeRange } from "../utils/business-config.util.js";
import {
    createDayClock,
    rangeSpanOnDay,
    type DayClockType,
    type ParsedRangeType,
} from "../utils/civil-day.util.js";
import {
    clockMilliseconds,
    hasCalendarUnits,
    readDuration,
    stepRequirement,
} from "../utils/duration.util.js";
import { rangeError, typeError } from "../utils/error.util.js";
import {
    mergeIntervalList,
    readIntervalList,
    createStepper,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FindAvailableSlotsArgumentsType } from "./find-available-slots.type.js";

const maximumSlotCount = 100_000;
const maximumStepCount = 100_000;

/**
 * Finds free slots of a fixed length inside a window.
 *
 * Busy intervals are merged, and an empty one blocks nothing. Each slot
 * starts at `within.start` plus a multiple of `step` and must fit entirely
 * in free time. `dailyWindow` keeps only slots that lie inside one
 * occurrence of that clock range, so a window that continues past midnight
 * never lets a slot cover the closed hours around it. A date-only
 * `within` or `busy` value is midnight in `timeZone`.
 *
 * @returns The free slots, oldest first, or `undefined` when `within`, a busy interval, or a duration is not usable.
 * @throws {@link TypeError} When `busy` is not an array, or `dailyWindow` is not a range.
 * @throws {@link RangeError} When `dailyWindow` has a bound that is not a time of day, `slotDuration` or `step` does not move forward, the result would exceed 100000 slots, `within` holds more than 100000 steps to check, or `timeZone` is unusable.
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
    if (!Array.isArray(busy)) {
        throw typeError({
            functionName: "findAvailableSlots",
            argumentName: "busy",
            requirement: "an array of intervals",
            value: busy,
        });
    }

    const zone = resolveTimeZone({
        functionName: "findAvailableSlots",
        timeZone,
    });
    const window =
        dailyWindow === undefined
            ? undefined
            : readTimeRange({
                  range: dailyWindow as TimeRangeType,
                  functionName: "findAvailableSlots",
                  argumentName: "dailyWindow",
              });
    const slotLength = readDuration(slotDuration);
    const stepLength = readDuration(step ?? slotDuration);
    for (const [name, duration, value] of [
        ["slotDuration", slotLength, slotDuration],
        ["step", stepLength, step ?? slotDuration],
    ] as const) {
        const requirement =
            duration === undefined ? undefined : stepRequirement(duration);
        if (requirement !== undefined) {
            throw rangeError({
                functionName: "findAvailableSlots",
                argumentName: name,
                requirement,
                value,
            });
        }
    }

    const interval = readIntervalOrUndefined({
        functionName: "findAvailableSlots",
        value: within,
        timeZone: zone,
    });
    const busyIntervals = readIntervalList({
        functionName: "findAvailableSlots",
        intervals: busy,
        timeZone: zone,
    });
    if (
        slotLength === undefined ||
        stepLength === undefined ||
        interval === undefined ||
        busyIntervals === undefined
    ) {
        return undefined;
    }

    const merged = mergeIntervalList({
        intervals: busyIntervals,
        mergeTouching: true,
    });
    const clock = createDayClock({
        timeZone: zone,
    });
    const stepTo = createStepper({
        functionName: "findAvailableSlots",
        start: interval.start.getTime(),
        step: stepLength,
        clock,
    });
    const start = interval.start.getTime();
    const end = interval.end.getTime();
    const slots: IntervalType[] = [];
    let busyIndex = 0;
    let index = 0;
    for (let checked = 0; ; checked += 1) {
        if (checked > maximumStepCount) {
            throw rangeError({
                functionName: "findAvailableSlots",
                argumentName: "within",
                requirement: "at most 100000 steps long",
                value: within,
            });
        }

        const cursor = stepTo(index);
        if (!(cursor < end)) break;

        // A day that the zone skips whole, such as 30 December 2011 in Samoa,
        // starts where the next day does, and gives one slot and not two.
        if (cursor === slots[slots.length - 1]?.start.getTime()) {
            index += 1;
            continue;
        }

        const slotEnd = createStepper({
            functionName: "findAvailableSlots",
            start: cursor,
            step: slotLength,
            clock,
        })(1);
        if (!(slotEnd <= end)) break;

        while (
            busyIndex < merged.length &&
            (merged[busyIndex] as IntervalType).end.getTime() <= cursor
        ) {
            busyIndex += 1;
        }

        const blocker = merged[busyIndex];
        const skipTo =
            blocker !== undefined && blocker.start.getTime() < slotEnd
                ? blocker.end.getTime()
                : window === undefined
                  ? undefined
                  : nextWindowStart({ clock, window, cursor, slotEnd });
        if (skipTo !== undefined) {
            index = Math.max(
                index + 1,
                firstStepAtOrAfter({
                    instant: skipTo - start,
                    step: stepLength,
                }),
            );
            continue;
        }

        slots.push({ start: new Date(cursor), end: new Date(slotEnd) });
        if (slots.length > maximumSlotCount) {
            throw rangeError({
                functionName: "findAvailableSlots",
                argumentName: "within",
                requirement: "at most 100000 slots",
                value: within,
            });
        }
        index += 1;
    }

    return slots;
}

/**
 * Checks a slot against the daily window.
 *
 * @returns `undefined` when the slot lies inside one occurrence of the window, otherwise the instant the window opens next.
 */
function nextWindowStart({
    clock,
    window,
    cursor,
    slotEnd,
}: {
    clock: DayClockType;
    window: ParsedRangeType;
    cursor: number;
    slotEnd: number;
}): number | undefined {
    const day = clock.dayOf({ epochMilliseconds: cursor });
    const spans = [day - 1, day, day + 1].map((spanDay) =>
        rangeSpanOnDay({
            clock,
            day: spanDay,
            range: window,
            nextDayOpen: true,
        }),
    );
    if (
        spans.some(
            (span) => span && span.start <= cursor && slotEnd <= span.end,
        )
    ) {
        return undefined;
    }

    return (
        spans.find((span) => span !== undefined && span.start > cursor)
            ?.start ?? clock.startOf({ day: day + 1 })
    );
}

/**
 * A step count that does not pass the first step at or after a distance.
 *
 * A clock step gives that step exactly. A calendar step gives one a few
 * steps early, using its longest length, and the caller walks the rest.
 *
 * @param instant - The distance from the start, in milliseconds.
 */
function firstStepAtOrAfter({
    instant,
    step,
}: {
    instant: number;
    step: DurationType;
}): number {
    if (!hasCalendarUnits(step)) {
        return Math.ceil(instant / clockMilliseconds(step));
    }

    const longest =
        ((step.years ?? 0) * 366 +
            (step.months ?? 0) * 31 +
            (step.weeks ?? 0) * 7 +
            (step.days ?? 0)) *
            MILLISECONDS_PER_DAY +
        clockMilliseconds(step);

    return Math.max(
        0,
        Math.floor((instant - 3 * MILLISECONDS_PER_DAY) / longest),
    );
}
