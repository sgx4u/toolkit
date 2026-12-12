import type { IntervalType } from "../types/interval.type.js";
import { typeError } from "../utils/error.util.js";
import {
    readIntervalList,
    readIntervalOrUndefined,
    subtractIntervalList,
} from "../utils/interval.util.js";
import type { SubtractIntervalsArgumentsType } from "./subtract-intervals.type.js";

/**
 * Returns the parts of the source interval that `removed` does not cover.
 *
 * An empty removed interval covers nothing and cuts nothing.
 *
 * @returns The remaining pieces, sorted, without empty pieces, or `undefined` when the source or a removed interval is not usable.
 * @throws {@link TypeError} When `removed` is not an array.
 * @example
 * subtractIntervals({
 *   start: new Date(0),
 *   end: new Date(10),
 *   removed: [{ start: new Date(2), end: new Date(4) }],
 * })?.length; // 2
 */
export function subtractIntervals({
    start,
    end,
    removed,
}: SubtractIntervalsArgumentsType): IntervalType[] | undefined {
    if (!Array.isArray(removed)) {
        throw typeError({
            functionName: "subtractIntervals",
            argumentName: "removed",
            requirement: "an array of intervals",
            value: removed,
        });
    }

    const source = readIntervalOrUndefined({
        functionName: "subtractIntervals",
        value: { start, end },
    });
    const cuts = readIntervalList({
        functionName: "subtractIntervals",
        intervals: removed,
    });
    if (source === undefined || cuts === undefined) return undefined;

    return subtractIntervalList({ source, removed: cuts });
}
