import type { IntervalType } from "../types/interval.type.js";
import { isUsableStep, readDuration } from "../utils/duration.util.js";
import { createDayClock } from "../utils/civil-day.util.js";
import {
    createStepper,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { SplitIntervalArgumentsType } from "./split-interval.type.js";

const maximumPieceCount = 100_000;

/**
 * Splits an interval into consecutive pieces of `step`.
 *
 * Piece `n` starts at `start` plus `n` steps, so a month step from January
 * 31 gives February 28 or 29, then March 31, then April 30. Every piece
 * edge is counted from `start` and rounded to the nearest millisecond, so
 * a step of 1.5 milliseconds gives edges at 2, 3, 5, 6. The last piece is
 * shorter when the interval does not divide evenly, and an empty remainder
 * is not emitted. An empty interval returns `[]`. Hours and smaller units
 * are elapsed time. Days, weeks, months, and years step on the wall clock
 * in `timeZone`. One calendar day across the 2024 spring-forward in
 * `America/New_York` is 23 hours, and a step that lands in a skipped wall
 * time moves forward by the gap, as `addDuration` does. A day that the
 * zone skips whole, such as 30 December 2011 in `Pacific/Apia`, has no
 * piece. A date-only `start` or `end` is midnight in `timeZone`. The
 * returned `Date` objects are new, and the inputs are not mutated. An end
 * before the start, a date that is not real, a `step` that is not a
 * duration, a zero, negative, or sub-millisecond step, an unusable
 * `timeZone`, or more than 100000 pieces gives `undefined`.
 *
 * @example
 * splitInterval({
 *     start: new Date(0),
 *     end: new Date(10),
 *     step: { milliseconds: 4 },
 * })?.map((piece) => [piece.start.getTime(), piece.end.getTime()]) // [[0, 4], [4, 8], [8, 10]]
 * @example
 * splitInterval({
 *     start: new Date(0),
 *     end: new Date(0),
 *     step: { milliseconds: 4 },
 * }) // []
 * @example
 * splitInterval({
 *     start: new Date("2026-01-31T00:00:00Z"),
 *     end: new Date("2026-03-15T00:00:00Z"),
 *     step: { months: 1 },
 *     timeZone: "UTC",
 * })?.map((piece) => [piece.start.toISOString(), piece.end.toISOString()]) // [["2026-01-31T00:00:00.000Z", "2026-02-28T00:00:00.000Z"], ["2026-02-28T00:00:00.000Z", "2026-03-15T00:00:00.000Z"]]
 * @see {@link divideInterval} Splits an interval into equal parts.
 * @see {@link listDatesInInterval} Lists the dates inside an interval.
 * @see {@link getIntervalDuration} Returns the length of an interval.
 * @see {@link addDuration} Adds a duration to a date.
 * @see {@link bucketDatesByUnit} Groups dates into calendar buckets.
 */
export function splitInterval(
    splitIntervalArguments: SplitIntervalArgumentsType,
): IntervalType[] | undefined {
    const { start, end, step: stepInput, timeZone } = splitIntervalArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const duration = readDuration(stepInput);
    if (duration === undefined || !isUsableStep(duration)) return undefined;

    const checked = readIntervalOrUndefined({
        value: { start, end },
        timeZone: zone,
    });
    if (checked === undefined) return undefined;

    const intervalStart = checked.start.getTime();
    const intervalEnd = checked.end.getTime();
    const stepTo = createStepper({
        start: intervalStart,
        step: duration,
        clock: createDayClock({
            timeZone: zone,
        }),
    });
    const pieces: IntervalType[] = [];
    let cursor = intervalStart;
    for (let count = 1; cursor < intervalEnd; count += 1) {
        if (pieces.length === maximumPieceCount) return undefined;

        const stepped = stepTo(count);
        // A day that the zone skips whole, such as 30 December 2011 in Samoa,
        // starts where the next day does, so it has no piece of its own.
        // The step moves forward, so a later count gets past the cursor.
        if (stepped <= cursor) continue;

        const next = Number.isFinite(stepped)
            ? Math.min(stepped, intervalEnd)
            : intervalEnd;
        pieces.push({ start: new Date(cursor), end: new Date(next) });
        cursor = next;
    }

    return pieces;
}
