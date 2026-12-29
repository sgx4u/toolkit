import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type { DurationType } from "../types/duration.type.js";
import type { IntervalType } from "../types/interval.type.js";
import { readTimeRange } from "../utils/business-config.util.js";
import { createDayClock, rangeSpanOnDay } from "../utils/civil-day.util.js";
import type { DayClockType, ParsedRangeType } from "../utils/civil-day.util.js";
import {
    clockMilliseconds,
    hasCalendarUnits,
    isUsableStep,
    readDuration,
} from "../utils/duration.util.js";
import {
    mergeIntervalList,
    readIntervalList,
    createStepper,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FindAvailableSlotsArgumentsType } from "./find-available-slots.type.js";

const maximumStepCount = 100_000;

/**
 * Finds free slots of a fixed length inside a window.
 *
 * Busy intervals are merged, and an empty one blocks nothing. Each slot
 * starts at `within.start` plus a multiple of `step` and must fit entirely
 * in free time and inside `within`. `dailyWindow` keeps only slots that
 * lie inside one occurrence of that clock range, so a window that
 * continues past midnight never lets a slot cover the closed hours around
 * it. A date-only `within` or `busy` value is midnight in `timeZone`. A
 * step or slot that lands in a skipped wall time moves forward by the gap,
 * as `addDuration` does. A day that the zone skips whole, such as 30
 * December 2011 in `Pacific/Apia`, gives no slot of its own. The returned
 * `Date` objects are new, and the inputs are not mutated. A `within`, busy
 * interval, or duration that is not usable, a `dailyWindow` that is not a
 * range of times of day, a step or slot duration that does not move time
 * forward, an unusable `timeZone`, more than 100000 slots, or more than
 * 100000 steps to check gives `undefined`.
 *
 * @example
 * findAvailableSlots({
 *     busy: [{ start: new Date(10), end: new Date(20) }],
 *     within: { start: new Date(0), end: new Date(40) },
 *     slotDuration: { milliseconds: 10 },
 *     timeZone: "UTC",
 * })?.map((slot) => [slot.start.getTime(), slot.end.getTime()]) // [[0, 10], [20, 30], [30, 40]]
 * @example
 * findAvailableSlots({
 *     busy: [],
 *     within: {
 *         start: new Date("2026-11-26T08:00:00Z"),
 *         end: new Date("2026-11-26T18:00:00Z"),
 *     },
 *     slotDuration: { hours: 1 },
 *     dailyWindow: { start: "09:00", end: "17:00" },
 *     timeZone: "UTC",
 * })?.[0]?.start.toISOString() // "2026-11-26T09:00:00.000Z"
 * @see {@link mergeIntervals} Joins the busy intervals before the search.
 * @see {@link doIntervalsOverlap} Reports whether two intervals overlap.
 * @see {@link isWithinInterval} Tests an instant against a window.
 */
export function findAvailableSlots(
    findAvailableSlotsArguments: FindAvailableSlotsArgumentsType,
): IntervalType[] | undefined {
    const {
        busy,
        within,
        slotDuration,
        step = slotDuration,
        dailyWindow,
        timeZone,
    } = findAvailableSlotsArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const window =
        dailyWindow === undefined
            ? undefined
            : readTimeRange({ range: dailyWindow });
    if (dailyWindow !== undefined && window === undefined) return undefined;

    const slotLength = readDuration(slotDuration);
    const stepLength = readDuration(step);
    if (
        slotLength === undefined ||
        stepLength === undefined ||
        !isUsableStep(slotLength) ||
        !isUsableStep(stepLength)
    ) {
        return undefined;
    }

    const interval = readIntervalOrUndefined({
        value: within,
        timeZone: zone,
    });
    const busyIntervals = readIntervalList({
        intervals: busy,
        timeZone: zone,
    });
    if (interval === undefined || busyIntervals === undefined) {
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
        if (checked > maximumStepCount) return undefined;

        // A larger index cannot be counted exactly, so slots would be missed.
        if (index > Number.MAX_SAFE_INTEGER) return undefined;

        const cursor = stepTo(index);
        if (!(cursor < end)) break;

        // A day that the zone skips whole, such as 30 December 2011 in Samoa,
        // starts where the next day does, and gives one slot and not two.
        if (cursor === slots[slots.length - 1]?.start.getTime()) {
            index += 1;
            continue;
        }

        const slotEnd = createStepper({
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
