import type { IntervalInputType } from "../types/interval.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readIntervalList } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type {
    FindIntervalConflictsArgumentsType,
    IntervalConflictType,
} from "./find-interval-conflicts.type.js";

const maximumResultCount = 100_000;

/**
 * Lists every pair of overlapping half-open intervals.
 *
 * The call takes the list itself or one arguments object. Intervals that
 * only touch at an endpoint do not overlap. An empty interval covers
 * nothing, so it never appears in a pair. Each pair is listed once, with
 * `firstIndex` less than `secondIndex`, and the result is ordered by those
 * indexes. The sweep sorts by start and compares each interval with the
 * ones still open, so a list with few overlaps does not compare every
 * pair. More than 100000 pairs gives `undefined`. An interval that is not
 * usable, or a `timeZone` the runtime cannot use, gives `undefined`. The
 * returned `Date` objects are new, and the inputs are not mutated.
 *
 * @returns The overlapping pairs, or `undefined` when the call has no usable answer.
 * @example
 * findIntervalConflicts({
 *     intervals: [
 *         { start: new Date(0), end: new Date(10) },
 *         { start: new Date(5), end: new Date(15) },
 *         { start: new Date(15), end: new Date(20) },
 *     ],
 * })?.length // 1
 * @see {@link doIntervalsOverlap} Reports whether two intervals overlap.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 * @see {@link mergeIntervals} Joins overlapping intervals.
 * @see {@link assignIntervalLanes} Places overlapping intervals on calendar lanes.
 * @see {@link getPeakOverlap} Returns the busiest overlap of a list.
 */
export function findIntervalConflicts(
    input: readonly IntervalInputType[] | FindIntervalConflictsArgumentsType,
): IntervalConflictType[] | undefined {
    const { intervals, timeZone }: FindIntervalConflictsArgumentsType =
        isArgumentsObject(input) ? input : { intervals: input };
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const read = readIntervalList({ intervals, timeZone });
    if (read === undefined) return undefined;

    const ordered = read
        .map((interval, index) => ({
            index,
            start: interval.start.getTime(),
            end: interval.end.getTime(),
        }))
        .sort((left, right) => left.start - right.start);

    const active: typeof ordered = [];
    const conflicts: IntervalConflictType[] = [];
    for (const item of ordered) {
        if (item.end <= item.start) continue;

        let kept = 0;
        for (const open of active) {
            if (open.end > item.start) {
                active[kept] = open;
                kept += 1;
            }
        }

        active.length = kept;

        for (const open of active) {
            if (conflicts.length >= maximumResultCount) return undefined;

            conflicts.push({
                firstIndex: Math.min(open.index, item.index),
                secondIndex: Math.max(open.index, item.index),
                overlap: {
                    start: new Date(item.start),
                    end: new Date(Math.min(open.end, item.end)),
                },
            });
        }

        active.push(item);
    }

    conflicts.sort(
        (left, right) =>
            left.firstIndex - right.firstIndex ||
            left.secondIndex - right.secondIndex,
    );

    return conflicts;
}
