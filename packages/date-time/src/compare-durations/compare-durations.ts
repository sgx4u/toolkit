import { measureDuration } from "../utils/duration-length.util.js";
import type { CompareDurationsArgumentsType } from "./compare-durations.type.js";

/**
 * Compares two durations by their length.
 *
 * Months and years need `relativeTo`, because their length depends on the
 * calendar. Without `relativeTo`, a day is 24 hours and a week is 7 days.
 * With `relativeTo`, one calendar day can be shorter than 24 elapsed hours
 * across a daylight-saving gap. The result is `-1` when `first` is shorter,
 * `1` when it is longer, and `0` when the lengths match. A duration,
 * `relativeTo`, or `timeZone` that is not usable is `undefined`, and so is
 * a length too large for a number, or months or years without `relativeTo`.
 *
 * @returns `-1`, `0`, or `1`, or `undefined` when a length cannot be measured.
 * @example
 * compareDurations({ first: { hours: 2 }, second: { minutes: 90 } }) // 1
 * compareDurations({
 *     first: { months: 1 },
 *     second: { days: 29 },
 *     relativeTo: "2024-01-31T00:00:00Z",
 *     timeZone: "UTC",
 * }) // 0
 * @see {@link durationToMilliseconds} Measures one duration.
 * @see {@link addDurations} Adds two durations field by field.
 */
export function compareDurations(
    compareDurationsArguments: CompareDurationsArgumentsType,
): -1 | 0 | 1 | undefined {
    const { first, second, relativeTo, timeZone } = compareDurationsArguments;
    const left = measureDuration({ duration: first, relativeTo, timeZone });
    const right = measureDuration({ duration: second, relativeTo, timeZone });
    if (left === undefined || right === undefined) return undefined;

    if (left < right) return -1;
    if (left > right) return 1;

    return 0;
}
