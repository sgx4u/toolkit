import type { IntervalType } from "../types/interval.type.js";
import { typeError } from "../utils/error.util.js";
import { mergeIntervalList, readIntervalList } from "../utils/interval.util.js";
import type { MergeIntervalsArgumentsType } from "./merge-intervals.type.js";

/**
 * Returns the sorted union of intervals, with overlaps joined.
 *
 * The input array is not reordered. An empty interval covers nothing, so
 * it is dropped.
 *
 * @returns New intervals sorted by start, or `undefined` when an interval is not usable.
 * @throws {@link TypeError} When `intervals` is not an array.
 * @example
 * mergeIntervals({
 *   intervals: [
 *     { start: new Date(0), end: new Date(10) },
 *     { start: new Date(10), end: new Date(20) },
 *   ],
 * })?.length; // 1
 */
export function mergeIntervals({
    intervals,
    mergeTouching = true,
}: MergeIntervalsArgumentsType): IntervalType[] | undefined {
    if (!Array.isArray(intervals)) {
        throw typeError({
            functionName: "mergeIntervals",
            argumentName: "intervals",
            requirement: "an array of intervals",
            value: intervals,
        });
    }

    const read = readIntervalList({
        functionName: "mergeIntervals",
        intervals,
    });
    if (read === undefined) return undefined;

    return mergeIntervalList({ intervals: read, mergeTouching });
}
