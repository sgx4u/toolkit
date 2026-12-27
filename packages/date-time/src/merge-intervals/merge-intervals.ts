import type {
    IntervalInputType,
    IntervalType,
} from "../types/interval.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { mergeIntervalList, readIntervalList } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { MergeIntervalsArgumentsType } from "./merge-intervals.type.js";

/**
 * Returns the sorted union of intervals, with overlaps joined.
 *
 * The call takes the list itself or one arguments object; an argument that
 * is an object and is not an array is the arguments object. The input
 * array is not reordered. The result is sorted by start. An empty interval
 * covers nothing, so it is dropped, whether or not it falls inside another
 * interval. A date-only string is midnight in `timeZone`. The returned
 * `Date` objects are new, and the inputs are not mutated. An interval that
 * is not usable, or a `timeZone` the runtime cannot use gives `undefined`.
 *
 * @example
 * mergeIntervals({
 *     intervals: [
 *         { start: new Date(0), end: new Date(10) },
 *         { start: new Date(10), end: new Date(20) },
 *     ],
 * })?.length // 1
 * @example
 * mergeIntervals({
 *     intervals: [
 *         { start: new Date(0), end: new Date(10) },
 *         { start: new Date(10), end: new Date(20) },
 *     ],
 *     mergeTouching: false,
 * })?.length // 2
 * @example
 * mergeIntervals({
 *     intervals: [
 *         { start: new Date(10), end: new Date(20) },
 *         { start: new Date(0), end: new Date(15) },
 *     ],
 * })?.[0]?.end.getTime() // 20
 * @see {@link getIntervalGaps} Returns the uncovered time between intervals.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 * @see {@link isValidInterval} Reports whether a value is a usable interval.
 * @see {@link doIntervalsOverlap} Reports whether two intervals overlap.
 * @see {@link findAvailableSlots} Finds free slots of a fixed length inside a window.
 * @see {@link subtractIntervals} Returns the parts of the source interval that `removed` does not cover.
 * @see {@link assignIntervalLanes} Places overlapping intervals on calendar lanes.
 * @see {@link getPeakOverlap} Returns the busiest overlap of a list.
 */
export function mergeIntervals(
    input: readonly IntervalInputType[] | MergeIntervalsArgumentsType,
): IntervalType[] | undefined {
    const {
        intervals,
        mergeTouching = true,
        timeZone,
    }: MergeIntervalsArgumentsType = isArgumentsObject(input)
        ? input
        : { intervals: input };
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const read = readIntervalList({
        intervals,
        timeZone,
    });
    if (read === undefined) return undefined;

    return mergeIntervalList({ intervals: read, mergeTouching });
}
