import {
    intersectionOf,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { DoIntervalsOverlapArgumentsType } from "./do-intervals-overlap.type.js";

/**
 * Reports whether two half-open intervals share an instant.
 *
 * Intervals that only touch at an endpoint do not overlap unless
 * `countTouchingAsOverlap` is `true`. A non-empty interval overlaps itself.
 * An empty interval covers nothing, so it never overlaps; with
 * `countTouchingAsOverlap` it still touches the intervals that share its
 * instant. The inputs are not mutated. A date-only string is midnight in
 * `timeZone`. An interval that is not usable, or a `timeZone` the runtime
 * cannot use, gives `false`.
 *
 * @example
 * doIntervalsOverlap({
 *     first: { start: new Date(0), end: new Date(10) },
 *     second: { start: new Date(10), end: new Date(20) },
 * }) // false
 * @example
 * doIntervalsOverlap({
 *     first: { start: new Date(0), end: new Date(10) },
 *     second: { start: new Date(10), end: new Date(20) },
 *     countTouchingAsOverlap: true,
 * }) // true
 * @see {@link getIntervalIntersection} Returns the overlapping range.
 * @see {@link mergeIntervals} Joins overlapping intervals.
 * @see {@link isWithinInterval} Tests one instant against an interval.
 * @see {@link doesIntervalContain} Reports whether one interval contains another.
 * @see {@link findAvailableSlots} Finds free slots of a fixed length inside a window.
 * @see {@link findIntervalConflicts} Lists every pair of overlapping intervals.
 * @see {@link assignIntervalLanes} Places overlapping intervals on calendar lanes.
 * @see {@link getPeakOverlap} Returns the busiest overlap of a list.
 */
export function doIntervalsOverlap(
    doIntervalsOverlapArguments: DoIntervalsOverlapArgumentsType,
): boolean {
    const {
        first,
        second,
        countTouchingAsOverlap = false,
        timeZone,
    } = doIntervalsOverlapArguments;
    if (!isUsableTimeZoneOption(timeZone)) return false;

    const firstInterval = readIntervalOrUndefined({ value: first, timeZone });
    const secondInterval = readIntervalOrUndefined({ value: second, timeZone });
    if (firstInterval === undefined || secondInterval === undefined) {
        return false;
    }

    if (countTouchingAsOverlap) {
        return (
            firstInterval.start <= secondInterval.end &&
            secondInterval.start <= firstInterval.end
        );
    }

    return (
        intersectionOf({ first: firstInterval, second: secondInterval }) !==
        undefined
    );
}
