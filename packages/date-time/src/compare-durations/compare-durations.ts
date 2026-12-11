import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { elapsedMilliseconds } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { readDuration } from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { CompareDurationsArgumentsType } from "./compare-durations.type.js";

/**
 * Compares two durations by their length.
 *
 * Months and years need `relativeTo`, because their length depends on the
 * calendar.
 *
 * @returns `-1`, `0`, or `1`, or `undefined` when either duration or `relativeTo` is not usable.
 * @throws {@link RangeError} When a calendar unit has no `relativeTo`, or `timeZone` is unusable.
 * @example
 * compareDurations({
 *   first: { hours: 2 },
 *   second: { minutes: 90 },
 * }); // 1
 */
export function compareDurations({
    first,
    second,
    relativeTo,
    timeZone,
}: CompareDurationsArgumentsType): -1 | 0 | 1 | undefined {
    const left = durationMilliseconds({
        duration: first,
        relativeTo,
        timeZone,
        argumentName: "first",
    });
    const right = durationMilliseconds({
        duration: second,
        relativeTo,
        timeZone,
        argumentName: "second",
    });
    if (left === undefined || right === undefined) return undefined;

    if (left < right) return -1;
    if (left > right) return 1;

    return 0;
}

/**
 * Measures `duration` in signed milliseconds.
 * Months and years are measured from `relativeTo`.
 *
 * @returns Signed milliseconds, or `undefined` when the duration is not usable.
 * @throws {@link RangeError} When months or years are present without `relativeTo`.
 */
function durationMilliseconds({
    duration,
    relativeTo,
    timeZone,
    argumentName,
}: {
    duration: DurationType;
    relativeTo: DateInputType | undefined;
    timeZone: string | undefined;
    argumentName: "first" | "second";
}): number | undefined {
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    if (
        ((checked.years ?? 0) !== 0 || (checked.months ?? 0) !== 0) &&
        relativeTo === undefined
    ) {
        throw rangeError({
            functionName: "compareDurations",
            argumentName,
            requirement: 'free of months and years, or pass "relativeTo"',
            value: duration,
        });
    }

    if (relativeTo !== undefined) {
        const zone = resolveTimeZone({
            functionName: "compareDurations",
            timeZone,
        });
        const start = readDateInput({
            functionName: "compareDurations",
            value: relativeTo,
            timeZone: zone,
        });
        if (start === undefined) return undefined;

        return elapsedMilliseconds({
            functionName: "compareDurations",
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
