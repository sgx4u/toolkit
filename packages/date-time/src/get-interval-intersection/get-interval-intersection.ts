import type { IntervalType } from "../types/interval.type.js";
import {
    intersectionOf,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import type { GetIntervalIntersectionArgumentsType } from "./get-interval-intersection.type.js";

/**
 * Returns the shared part of two intervals.
 *
 * An empty interval covers nothing, so it shares nothing.
 *
 * @returns The overlap, or `undefined` when there is none or an interval is not usable.
 * @example
 * getIntervalIntersection({
 *   first: { start: new Date(0), end: new Date(10) },
 *   second: { start: new Date(5), end: new Date(15) },
 * })?.start.getTime(); // 5
 */
export function getIntervalIntersection({
    first,
    second,
}: GetIntervalIntersectionArgumentsType): IntervalType | undefined {
    const firstInterval = readIntervalOrUndefined({
        functionName: "getIntervalIntersection",
        value: first,
    });
    const secondInterval = readIntervalOrUndefined({
        functionName: "getIntervalIntersection",
        value: second,
    });
    if (firstInterval === undefined || secondInterval === undefined) {
        return undefined;
    }

    return intersectionOf({ first: firstInterval, second: secondInterval });
}
