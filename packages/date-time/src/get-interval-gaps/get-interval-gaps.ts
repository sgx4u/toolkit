import type {
    IntervalInputType,
    IntervalType,
} from "../types/interval.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import {
    mergeIntervalList,
    readIntervalList,
    readIntervalOrUndefined,
    subtractIntervalList,
} from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { GetIntervalGapsArgumentsType } from "./get-interval-gaps.type.js";

/**
 * Returns the uncovered time between intervals.
 *
 * The call takes the list itself or one arguments object; an argument that is
 * an object and is not an array is the arguments object. When `within` is
 * set, the result is the part of that window the intervals do not cover.
 * Otherwise the result is the gaps between the sorted intervals. Touching
 * intervals leave no gap. An empty interval is ignored. A covered interval
 * that starts after `within` ends does not change the gaps inside `within`.
 * The result is sorted and has no empty interval. The inputs are not mutated.
 * A date-only string is midnight in `timeZone`. An interval that is not
 * usable, in the list or as `within`, or a `timeZone` the runtime cannot use
 * gives `undefined`.
 *
 * @example
 * getIntervalGaps({
 *     intervals: [
 *         { start: new Date(0), end: new Date(5) },
 *         { start: new Date(10), end: new Date(15) },
 *     ],
 * })?.map((gap) => [gap.start.getTime(), gap.end.getTime()]) // [[5, 10]]
 * @example
 * getIntervalGaps({
 *     intervals: [{ start: new Date(5), end: new Date(10) }],
 *     within: {
 *         start: new Date(0),
 *         end: new Date(20),
 *     },
 * })?.map((gap) => [gap.start.getTime(), gap.end.getTime()]) // [[0, 5], [10, 20]]
 * @example
 * getIntervalGaps({
 *     intervals: [
 *         { start: new Date(0), end: new Date(10) },
 *         { start: new Date(10), end: new Date(20) },
 *     ],
 * })?.length // 0
 * @see {@link mergeIntervals} Joins overlapping intervals.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 * @see {@link isWithinInterval} Tests one instant against an interval.
 * @see {@link subtractIntervals} Returns the parts of an interval that others do not cover.
 * @see {@link getIntervalDuration} Returns the length of an interval as a duration.
 */
export function getIntervalGaps(
    input: readonly IntervalInputType[] | GetIntervalGapsArgumentsType,
): IntervalType[] | undefined {
    const { intervals, within, timeZone }: GetIntervalGapsArgumentsType =
        isArgumentsObject(input) ? input : { intervals: input };

    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const read = readIntervalList({ intervals, timeZone });
    if (read === undefined) return undefined;

    if (within !== undefined) {
        const window = readIntervalOrUndefined({ value: within, timeZone });

        return (
            window && subtractIntervalList({ source: window, removed: read })
        );
    }

    const merged = mergeIntervalList({ intervals: read, mergeTouching: true });
    const gaps: IntervalType[] = [];
    for (let index = 1; index < merged.length; index += 1) {
        const previous = merged[index - 1] as IntervalType;
        const current = merged[index] as IntervalType;
        gaps.push({
            start: previous.end,
            end: current.start,
        });
    }

    return gaps;
}
