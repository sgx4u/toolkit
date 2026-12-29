import type { DurationType } from "../types/duration.type.js";
import { MILLISECONDS_PER_FIXED_UNIT } from "../constants/time.constant.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { MillisecondsToDurationArgumentsType } from "./milliseconds-to-duration.type.js";

const order = [
    "week",
    "day",
    "hour",
    "minute",
    "second",
    "millisecond",
] as const;

/**
 * Splits a millisecond length into duration fields.
 *
 * The call takes the length itself or one arguments object. Zero fields are
 * omitted. The sign is applied to every field. `"week"` uses 7 days and
 * `"day"` uses 24 hours. `smallestUnit` must be a clock unit and must not be
 * larger than `largestUnit`. A length that is not a finite number, or a
 * `smallestUnit` larger than `largestUnit`, is `undefined`.
 *
 * @returns The duration, or `undefined` when there is none.
 * @example
 * millisecondsToDuration(5_400_000) // { hours: 1, minutes: 30 }
 * millisecondsToDuration({ milliseconds: -5_400_000 }) // { hours: -1, minutes: -30 }
 * millisecondsToDuration({ milliseconds: 8 * 86_400_000, largestUnit: "week" }) // { weeks: 1, days: 1 }
 * millisecondsToDuration({ milliseconds: 90_000, smallestUnit: "minute" }) // { minutes: 1.5 }
 * @see {@link negateDuration} Flips the sign of every field.
 * @see {@link isValidDuration} Reports whether a value is a duration.
 * @see {@link getIntervalDuration} Measures an interval as a duration.
 * @see {@link durationToMilliseconds} Returns the exact length of a duration in milliseconds.
 * @see {@link getCountdownParts} Splits the time remaining until a target into countdown fields.
 * @see {@link getEstimatedCompletion} Estimates remaining milliseconds until a job finishes.
 */
export function millisecondsToDuration(
    input: number | MillisecondsToDurationArgumentsType,
): DurationType | undefined {
    const {
        milliseconds,
        largestUnit = "day",
        smallestUnit = "millisecond",
    }: MillisecondsToDurationArgumentsType = isArgumentsObject(input)
        ? input
        : { milliseconds: input };
    if (!Number.isFinite(milliseconds)) {
        return undefined;
    }

    const largestIndex = order.indexOf(largestUnit);
    const smallestIndex = order.indexOf(smallestUnit);
    if (smallestIndex < largestIndex) {
        return undefined;
    }

    const sign = milliseconds < 0 ? -1 : 1;
    let remaining = Math.abs(milliseconds);
    const duration: DurationType = {};
    for (let index = largestIndex; index <= smallestIndex; index += 1) {
        const unit = order[index] as (typeof order)[number];
        const size = MILLISECONDS_PER_FIXED_UNIT[unit];
        const field = `${unit}s` as const;

        if (index === smallestIndex) {
            const amount = (sign * remaining) / size;
            if (amount !== 0) {
                duration[field] = amount;
            }

            break;
        }

        const count = Math.floor(remaining / size);
        remaining -= count * size;
        if (count !== 0) {
            duration[field] = sign * count;
        }
    }

    return duration;
}
