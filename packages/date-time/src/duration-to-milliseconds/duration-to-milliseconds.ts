import { isArgumentsObject } from "../utils/arguments.util.js";
import { measureDuration } from "../utils/duration-length.util.js";
import type { DurationType } from "../types/duration.type.js";
import type { DurationToMillisecondsArgumentsType } from "./duration-to-milliseconds.type.js";

/**
 * Returns the exact length of a duration in milliseconds.
 *
 * The call takes the duration itself or one arguments object. An object
 * that has a `duration` field is the arguments object. Without
 * `relativeTo`, a day is 24 hours and a week is 7 days. Months or years
 * without `relativeTo` have no length and give `undefined`. A fractional
 * millisecond is kept when `relativeTo` is set. A duration, `relativeTo`,
 * or `timeZone` that is not usable is `undefined`, and so is a length too
 * large for a number.
 *
 * @returns The signed length in milliseconds, or `undefined` when the length cannot be measured.
 * @example
 * durationToMilliseconds({ hours: 1, minutes: 30 }) // 5400000
 * durationToMilliseconds({ duration: { hours: 1, minutes: 30 } }) // 5400000
 * durationToMilliseconds({
 *     duration: { months: 1 },
 *     relativeTo: "2026-01-31T00:00:00Z",
 *     timeZone: "UTC",
 * }) // 2419200000
 * @see {@link millisecondsToDuration} Splits a millisecond length into fields.
 * @see {@link normalizeDuration} Balances a duration so smaller units do not overflow.
 * @see {@link compareDurations} Compares two durations by their length.
 * @see {@link roundDuration} Rounds a duration to a unit.
 */
export function durationToMilliseconds(
    input: DurationType | DurationToMillisecondsArgumentsType,
): number | undefined {
    const {
        duration,
        relativeTo,
        timeZone,
    }: DurationToMillisecondsArgumentsType =
        isArgumentsObject(input) && "duration" in input
            ? input
            : { duration: input };

    return measureDuration({ duration, relativeTo, timeZone });
}
