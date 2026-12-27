import type { IntervalType } from "../types/interval.type.js";
import {
    readIntervalList,
    readIntervalOrUndefined,
    subtractIntervalList,
} from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { SubtractIntervalsArgumentsType } from "./subtract-intervals.type.js";

/**
 * Returns the parts of the source interval that `removed` does not cover.
 *
 * The pieces are sorted and half-open. Empty pieces are omitted. A removed
 * interval that lies outside the source leaves the source whole, and one
 * that starts after the source ends cuts nothing. An empty removed
 * interval covers nothing and cuts nothing. Overlapping removed intervals
 * are merged before the cut. Intervals are instants, so the cut follows
 * absolute time across a daylight-saving change. An empty source returns
 * `[]`. The returned `Date` objects are new, and the inputs are not
 * mutated. A date-only string is midnight in `timeZone`. A source or
 * removed interval that is not usable, including one whose end is before its
 * start, or a `timeZone` the runtime cannot use gives `undefined`.
 *
 * @example
 * subtractIntervals({
 *     start: new Date(0),
 *     end: new Date(10),
 *     removed: [{ start: new Date(2), end: new Date(4) }],
 * })?.map((piece) => [piece.start.getTime(), piece.end.getTime()]) // [[0, 2], [4, 10]]
 * @example
 * subtractIntervals({
 *     start: new Date(0),
 *     end: new Date(10),
 *     removed: [{ start: new Date(0), end: new Date(10) }],
 * }) // []
 * @example
 * subtractIntervals({
 *     start: new Date(0),
 *     end: new Date(10),
 *     removed: [],
 * })?.map((piece) => [piece.start.getTime(), piece.end.getTime()]) // [[0, 10]]
 * @see {@link mergeIntervals} Joins overlapping intervals.
 * @see {@link getIntervalGaps} Returns the uncovered time between intervals.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 * @see {@link subtractDuration} Subtracts a duration from a date.
 */
export function subtractIntervals(
    subtractIntervalsArguments: SubtractIntervalsArgumentsType,
): IntervalType[] | undefined {
    const { start, end, removed, timeZone } = subtractIntervalsArguments;
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const source = readIntervalOrUndefined({
        value: { start, end },
        timeZone,
    });
    const cuts = readIntervalList({
        intervals: removed,
        timeZone,
    });
    if (source === undefined || cuts === undefined) return undefined;

    return subtractIntervalList({ source, removed: cuts });
}
