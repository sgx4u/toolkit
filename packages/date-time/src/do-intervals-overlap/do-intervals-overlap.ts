import {
    intervalsOverlap,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import type { DoIntervalsOverlapArgumentsType } from "./do-intervals-overlap.type.js";

/**
 * Reports whether two half-open intervals overlap.
 *
 * By default, intervals that only touch at an endpoint do not overlap. An
 * empty interval covers nothing, so it never overlaps; with
 * `countTouchingAsOverlap` it counts as touching the intervals that share
 * its instant.
 *
 * @returns `true` when the intervals overlap, or `undefined` when either interval is not usable.
 * @example
 * doIntervalsOverlap({
 *   first: { start: new Date(0), end: new Date(10) },
 *   second: { start: new Date(10), end: new Date(20) },
 * }); // false
 */
export function doIntervalsOverlap({
    first,
    second,
    countTouchingAsOverlap = false,
}: DoIntervalsOverlapArgumentsType): boolean | undefined {
    const firstInterval = readIntervalOrUndefined({
        functionName: "doIntervalsOverlap",
        value: first,
    });
    const secondInterval = readIntervalOrUndefined({
        functionName: "doIntervalsOverlap",
        value: second,
    });
    if (firstInterval === undefined || secondInterval === undefined) {
        return undefined;
    }

    return intervalsOverlap({
        first: firstInterval,
        second: secondInterval,
        countTouchingAsOverlap,
    });
}
