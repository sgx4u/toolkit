import type { IntervalType } from "../types/interval.type.js";
import { readDuration, stepRequirement } from "../utils/duration.util.js";
import { createDayClock } from "../utils/civil-day.util.js";
import { rangeError } from "../utils/error.util.js";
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
 * Piece `n` starts at `start` plus `n` steps, so `{ months: 1 }` from the
 * 31st keeps landing on the 31st where the month has one. The last piece
 * is shorter when the interval does not divide evenly. A date-only
 * `start` or `end` is midnight in `timeZone`.
 *
 * @returns The pieces, oldest first. An empty interval returns `[]`. It returns `undefined` when the interval or `step` is not usable.
 * @throws {@link RangeError} When `step` is zero, negative, or shorter than one millisecond, `timeZone` is unusable, or the result would exceed 100000 pieces.
 * @example
 * splitInterval({ start: new Date(0), end: new Date(10), step: { milliseconds: 4 } })?.length; // 3
 */
export function splitInterval({
    start,
    end,
    step: stepInput,
    timeZone,
}: SplitIntervalArgumentsType): IntervalType[] | undefined {
    const zone = resolveTimeZone({ functionName: "splitInterval", timeZone });
    const duration = readDuration(stepInput);
    const requirement =
        duration === undefined ? undefined : stepRequirement(duration);
    if (requirement !== undefined) {
        throw rangeError({
            functionName: "splitInterval",
            argumentName: "step",
            requirement,
            value: stepInput,
        });
    }

    const checked = readIntervalOrUndefined({
        functionName: "splitInterval",
        value: { start, end },
        timeZone: zone,
    });
    if (duration === undefined || checked === undefined) return undefined;

    const intervalStart = checked.start.getTime();
    const intervalEnd = checked.end.getTime();
    const stepTo = createStepper({
        functionName: "splitInterval",
        start: intervalStart,
        step: duration,
        clock: createDayClock({
            timeZone: zone,
        }),
    });
    const pieces: IntervalType[] = [];
    let cursor = intervalStart;
    for (let count = 1; cursor < intervalEnd; count += 1) {
        if (pieces.length === maximumPieceCount) {
            throw rangeError({
                functionName: "splitInterval",
                argumentName: "interval",
                requirement: "at most 100000 pieces",
                value: { start, end },
            });
        }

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
