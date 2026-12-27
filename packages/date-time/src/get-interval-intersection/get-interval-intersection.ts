import type { IntervalType } from "../types/interval.type.js";
import {
    intersectionOf,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { GetIntervalIntersectionArgumentsType } from "./get-interval-intersection.type.js";

/**
 * Returns the shared part of two half-open intervals.
 *
 * The result includes the later start and excludes the earlier end. No
 * overlap, including intervals that only touch at an endpoint, gives
 * `undefined`. An empty interval covers nothing, so it shares nothing. A
 * date-only string is midnight in `timeZone`. An interval that is not usable,
 * or a `timeZone` the runtime cannot use, also gives `undefined`. The
 * returned `Date` objects are new, and the inputs are not mutated.
 *
 * @example
 * getIntervalIntersection({
 *     first: { start: new Date(0), end: new Date(10) },
 *     second: { start: new Date(5), end: new Date(15) },
 * })?.start.getTime() // 5
 * @example
 * getIntervalIntersection({
 *     first: { start: new Date(0), end: new Date(10) },
 *     second: { start: new Date(5), end: new Date(15) },
 * })?.end.getTime() // 10
 * @example
 * getIntervalIntersection({
 *     first: { start: new Date(0), end: new Date(5) },
 *     second: { start: new Date(5), end: new Date(10) },
 * }) // undefined
 * @see {@link doIntervalsOverlap} Reports whether two intervals overlap.
 * @see {@link doesIntervalContain} Reports whether one interval contains another.
 * @see {@link isWithinInterval} Tests one instant against an interval.
 * @see {@link mergeIntervals} Joins overlapping intervals.
 * @see {@link getIntervalGaps} Returns the uncovered time between intervals.
 * @see {@link isValidInterval} Reports whether a value is a half-open interval.
 * @see {@link subtractIntervals} Returns the parts of the source interval that `removed` does not cover.
 * @see {@link findIntervalConflicts} Lists every pair of overlapping intervals.
 */
export function getIntervalIntersection(
    getIntervalIntersectionArguments: GetIntervalIntersectionArgumentsType,
): IntervalType | undefined {
    const { first, second, timeZone } = getIntervalIntersectionArguments;
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const firstInterval = readIntervalOrUndefined({ value: first, timeZone });
    const secondInterval = readIntervalOrUndefined({ value: second, timeZone });
    if (firstInterval === undefined || secondInterval === undefined) {
        return undefined;
    }

    return intersectionOf({ first: firstInterval, second: secondInterval });
}
