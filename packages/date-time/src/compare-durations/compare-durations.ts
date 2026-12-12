import { measureDuration } from "../utils/duration-length.util.js";
import { readDuration } from "../utils/duration.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { CompareDurationsArgumentsType } from "./compare-durations.type.js";

/**
 * Compares two durations by their length.
 *
 * Months and years need `relativeTo`, because their length depends on the
 * calendar.
 *
 * @returns `-1`, `0`, or `1`, or `undefined` when either duration or `relativeTo` is not usable, or a length is too large for a number.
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
    const functionName = "compareDurations";
    const zone = resolveTimeZone({ functionName, timeZone });
    const [left, right] = (["first", "second"] as const).map((argumentName) => {
        const duration = readDuration({ first, second }[argumentName]);

        return (
            duration &&
            measureDuration({
                functionName,
                argumentName,
                duration,
                relativeTo,
                timeZone: zone,
            })
        );
    });
    if (left === undefined || right === undefined) return undefined;

    if (left < right) return -1;
    if (left > right) return 1;

    return 0;
}
