import type { DurationType } from "../types/duration.type.js";

import type { IntervalType } from "../types/interval.type.js";

import { addDurationToInstant } from "../utils/arithmetic.util.js";
import {
    clockMilliseconds,
    hasCalendarUnits,
    readDuration,
} from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { readInterval } from "../utils/interval.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { SplitIntervalArgumentsType } from "./split-interval.type.js";

const maximumPieceCount = 100_000;

/**
 * Splits an interval into consecutive pieces of `step`.
 *
 * The last piece is shorter when the interval does not divide evenly.
 * `{ months: 1 }` steps by calendar months in the zone.
 *
 * @returns The pieces, oldest first. An empty interval returns `[]`, or `undefined` when `step` is not usable or a step does not advance time.
 * @throws {@link RangeError} When `step` is zero, negative, or shorter than one millisecond, or the result would exceed 100000 pieces.
 * @example
 * splitInterval({ start: new Date(0), end: new Date(10), step: { milliseconds: 4 } })?.length; // 3
 */
export function splitInterval({
    start,
    end,
    step: stepInput,
    timeZone,
}: SplitIntervalArgumentsType): IntervalType[] | undefined {
    const checked = readInterval({
        functionName: "splitInterval",
        value: { start, end },
    });
    const duration = readDuration(stepInput);
    if (duration === undefined) return undefined;
    if (!isPositiveStep(duration)) {
        throw rangeError({
            functionName: "splitInterval",
            argumentName: "step",
            requirement:
                clockMilliseconds(duration) > 0
                    ? "at least one millisecond"
                    : "a positive duration",
            value: stepInput,
        });
    }

    const zone = resolveTimeZone({ functionName: "splitInterval", timeZone });
    const pieces: IntervalType[] = [];
    let cursor = checked.start.getTime();
    const intervalEnd = checked.end.getTime();
    while (cursor < intervalEnd) {
        const next = Math.trunc(
            addDurationToInstant({
                functionName: "splitInterval",
                epochMilliseconds: cursor,
                duration,
                timeZone: zone,
                disambiguation: "compatible",
                overflow: "constrain",
            }),
        );
        if (next <= cursor) {
            throw rangeError({
                functionName: "splitInterval",
                argumentName: "step",
                requirement: "a duration that moves time forward",
                value: stepInput,
            });
        }

        pieces.push({
            start: new Date(cursor),
            end: new Date(Math.min(next, intervalEnd)),
        });
        if (pieces.length > maximumPieceCount) {
            throw rangeError({
                functionName: "splitInterval",
                argumentName: "interval",
                requirement: "at most 100000 pieces",
                value: {
                    start,
                    end,
                },
            });
        }
        cursor = next;
    }

    return pieces;
}

function isPositiveStep(duration: DurationType): boolean {
    if (hasCalendarUnits(duration)) {
        return (
            (duration.years ?? 0) > 0 ||
            (duration.months ?? 0) > 0 ||
            (duration.weeks ?? 0) > 0 ||
            (duration.days ?? 0) > 0
        );
    }

    return clockMilliseconds(duration) >= 1;
}
