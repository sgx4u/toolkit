import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { elapsedMilliseconds } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { readDuration } from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DurationToMillisecondsArgumentsType } from "./duration-to-milliseconds.type.js";

/**
 * Returns the exact length of a duration in milliseconds.
 *
 * Without `relativeTo`, a day is 24 hours and a week is 7 days. Months or
 * years without `relativeTo` throw.
 *
 * @returns The signed length in milliseconds, or `undefined` when `duration` or `relativeTo` is not usable.
 * @throws {@link RangeError} When months or years are present without `relativeTo`, or `timeZone` is unusable.
 * @example
 * durationToMilliseconds({ duration: { hours: 1, minutes: 30 } }); // 5400000
 */
export function durationToMilliseconds({
    duration,
    relativeTo,
    timeZone,
}: DurationToMillisecondsArgumentsType): number | undefined {
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;
    if (
        ((checked.years ?? 0) !== 0 || (checked.months ?? 0) !== 0) &&
        relativeTo === undefined
    ) {
        throw rangeError({
            functionName: "durationToMilliseconds",
            argumentName: "duration",
            requirement: 'free of months and years, or pass "relativeTo"',
            value: duration,
        });
    }

    if (relativeTo !== undefined) {
        const zone = resolveTimeZone({
            functionName: "durationToMilliseconds",
            timeZone,
        });
        const start = readDateInput({
            functionName: "durationToMilliseconds",
            value: relativeTo,
            timeZone: zone,
        });
        if (start === undefined) return undefined;

        return elapsedMilliseconds({
            functionName: "durationToMilliseconds",
            epochMilliseconds: start.getTime(),
            duration: checked,
            timeZone: zone,
        });
    }

    return (
        (checked.weeks ?? 0) * 7 * MILLISECONDS_PER_DAY +
        (checked.days ?? 0) * MILLISECONDS_PER_DAY +
        (checked.hours ?? 0) * 3_600_000 +
        (checked.minutes ?? 0) * 60_000 +
        (checked.seconds ?? 0) * 1_000 +
        (checked.milliseconds ?? 0)
    );
}
