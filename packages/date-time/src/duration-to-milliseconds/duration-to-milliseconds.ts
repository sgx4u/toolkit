import { measureDuration } from "../utils/duration-length.util.js";
import { readDuration } from "../utils/duration.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DurationToMillisecondsArgumentsType } from "./duration-to-milliseconds.type.js";

/**
 * Returns the exact length of a duration in milliseconds.
 *
 * Without `relativeTo`, a day is 24 hours and a week is 7 days. Months or
 * years without `relativeTo` throw.
 *
 * @returns The signed length in milliseconds, or `undefined` when `duration` or `relativeTo` is not usable, or the length is too large for a number.
 * @throws {@link RangeError} When months or years are present without `relativeTo`, or `timeZone` is unusable.
 * @example
 * durationToMilliseconds({ duration: { hours: 1, minutes: 30 } }); // 5400000
 */
export function durationToMilliseconds({
    duration,
    relativeTo,
    timeZone,
}: DurationToMillisecondsArgumentsType): number | undefined {
    const functionName = "durationToMilliseconds";
    const zone = resolveTimeZone({ functionName, timeZone });
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    return measureDuration({
        functionName,
        duration: checked,
        relativeTo,
        timeZone: zone,
    });
}
