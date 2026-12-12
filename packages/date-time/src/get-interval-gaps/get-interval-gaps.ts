import type { IntervalType } from "../types/interval.type.js";
import { typeError } from "../utils/error.util.js";
import {
    mergeIntervalList,
    readIntervalList,
    readIntervalOrUndefined,
    subtractIntervalList,
} from "../utils/interval.util.js";
import type { GetIntervalGapsArgumentsType } from "./get-interval-gaps.type.js";

/**
 * Returns the uncovered time between intervals.
 *
 * When `within` is set, the result is the part of that window the
 * intervals do not cover. Otherwise the result is the gaps between the
 * sorted intervals. An empty interval covers nothing.
 *
 * @returns The gaps, sorted, without empty intervals, or `undefined` when an interval is not usable.
 * @throws {@link TypeError} When `intervals` is not an array.
 * @example
 * getIntervalGaps({
 *   intervals: [
 *     { start: new Date(0), end: new Date(5) },
 *     { start: new Date(10), end: new Date(15) },
 *   ],
 * })?.[0]?.start.getTime(); // 5
 */
export function getIntervalGaps({
    intervals,
    within,
}: GetIntervalGapsArgumentsType): IntervalType[] | undefined {
    if (!Array.isArray(intervals)) {
        throw typeError({
            functionName: "getIntervalGaps",
            argumentName: "intervals",
            requirement: "an array of intervals",
            value: intervals,
        });
    }

    const read = readIntervalList({
        functionName: "getIntervalGaps",
        intervals,
    });
    if (read === undefined) return undefined;

    const merged = mergeIntervalList({ intervals: read, mergeTouching: true });
    if (within !== undefined) {
        const window = readIntervalOrUndefined({
            functionName: "getIntervalGaps",
            value: within,
        });
        if (window === undefined) return undefined;

        return subtractIntervalList({ source: window, removed: merged });
    }

    const gaps: IntervalType[] = [];
    for (let index = 1; index < merged.length; index += 1) {
        const previous = merged[index - 1] as IntervalType;
        const current = merged[index] as IntervalType;
        gaps.push({ start: previous.end, end: current.start });
    }

    return gaps;
}
