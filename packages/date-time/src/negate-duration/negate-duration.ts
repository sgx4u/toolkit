import type { DurationType } from "../types/duration.type.js";
import { readDuration, negatedDuration } from "../utils/duration.util.js";

/**
 * Returns a duration with every field's sign flipped.
 *
 * Zero fields stay zero. The input is not changed. A value that is not a
 * valid duration, such as one with mixed signs, is `undefined`.
 *
 * @returns A new duration, or `undefined` when `duration` is not usable.
 * @example
 * negateDuration({ hours: 2 }) // { hours: -2 }
 * negateDuration({ hours: -2, minutes: -30 }) // { hours: 2, minutes: 30 }
 * negateDuration({ hours: 0 }) // { hours: 0 }
 * @see {@link millisecondsToDuration} Splits a millisecond length into fields.
 * @see {@link isValidDuration} Reports whether a value is a duration.
 * @see {@link getAgeAsDuration} Measures an age as a duration.
 * @see {@link addDurations} Adds two durations field by field.
 * @see {@link subtractDuration} Subtracts a duration from a date.
 */
export function negateDuration(
    duration: DurationType,
): DurationType | undefined {
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    return negatedDuration(checked);
}
