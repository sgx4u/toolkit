import type { IntervalInputType } from "../types/interval.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readIntervalList } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type {
    GetPeakOverlapArgumentsType,
    PeakOverlapType,
} from "./get-peak-overlap.type.js";

type SweepEventType = {
    time: number;
    delta: 1 | -1;
};

/**
 * Returns the most intervals active at one instant, and every stretch at
 * that count.
 *
 * The call takes the list itself or one arguments object. `count` is the
 * peak number of intervals that share an instant, and `intervals` holds
 * every maximal half-open stretch of time at that count, in order. An
 * empty list, or a list of only empty intervals, gives a count of `0` and
 * an empty list. An empty interval covers nothing, so it never raises the
 * count. Intervals that only touch at an endpoint do not overlap. The
 * returned `Date` objects are new, and the inputs are not mutated. An
 * interval that is not usable, or a `timeZone` the runtime cannot use,
 * gives `undefined`.
 *
 * @returns The peak overlap, or `undefined` when the call has no usable answer.
 * @example
 * getPeakOverlap({
 *     intervals: [
 *         { start: new Date(0), end: new Date(10) },
 *         { start: new Date(5), end: new Date(15) },
 *         { start: new Date(12), end: new Date(20) },
 *     ],
 * })?.count // 2
 * @see {@link assignIntervalLanes} Places the same intervals on calendar lanes.
 * @see {@link findIntervalConflicts} Lists every pair of overlapping intervals.
 * @see {@link doIntervalsOverlap} Reports whether two intervals overlap.
 * @see {@link mergeIntervals} Joins overlapping intervals.
 */
export function getPeakOverlap(
    input: readonly IntervalInputType[] | GetPeakOverlapArgumentsType,
): PeakOverlapType | undefined {
    const { intervals, timeZone }: GetPeakOverlapArgumentsType =
        isArgumentsObject(input) ? input : { intervals: input };
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const read = readIntervalList({ intervals, timeZone });
    if (read === undefined) return undefined;

    const events: SweepEventType[] = [];
    for (const interval of read) {
        const start = interval.start.getTime();
        const end = interval.end.getTime();
        if (end <= start) continue;

        events.push({ time: start, delta: 1 }, { time: end, delta: -1 });
    }

    if (events.length === 0) {
        return { count: 0, intervals: [] };
    }

    events.sort(
        (left, right) => left.time - right.time || left.delta - right.delta,
    );

    const peak = peakCount({ events });

    return {
        count: peak,
        intervals: peakStretches({ events, peak }),
    };
}

/** The highest number of intervals active at one instant. */
function peakCount({ events }: { events: readonly SweepEventType[] }): number {
    let count = 0;
    let peak = 0;
    for (const event of events) {
        count += event.delta;
        if (count > peak) peak = count;
    }

    return peak;
}

/** Every maximal stretch of time at `peak`. */
function peakStretches({
    events,
    peak,
}: {
    events: readonly SweepEventType[];
    peak: number;
}): PeakOverlapType["intervals"] {
    const stretches: PeakOverlapType["intervals"] = [];
    let count = 0;
    let stretchStart: number | undefined;
    let index = 0;
    while (index < events.length) {
        const time = (events[index] as SweepEventType).time;
        while (
            index < events.length &&
            (events[index] as SweepEventType).time === time
        ) {
            count += (events[index] as SweepEventType).delta;
            index += 1;
        }

        if (count === peak) {
            if (stretchStart === undefined) stretchStart = time;
            continue;
        }

        if (stretchStart !== undefined) {
            stretches.push({
                start: new Date(stretchStart),
                end: new Date(time),
            });
            stretchStart = undefined;
        }
    }

    return stretches;
}
