import type { IntervalInputType } from "../types/interval.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readIntervalList } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type {
    AssignIntervalLanesArgumentsType,
    IntervalLaneType,
} from "./assign-interval-lanes.type.js";

type PlacedIntervalType = {
    index: number;
    start: number;
    end: number;
};

/**
 * Places overlapping intervals on lanes for a calendar day view.
 *
 * The call takes the list itself or one arguments object. The result has
 * one `{ lane, laneCount }` per input interval, in input order. Intervals
 * are placed in order of start, then longer first, each in the lowest
 * free lane. Overlapping intervals never share a lane. Intervals that
 * only touch at an endpoint do not overlap, so they may share a lane.
 * `laneCount` is the number of lanes of the connected group of
 * overlapping intervals, so every interval of a group gets the same
 * width. An empty interval covers nothing, so it overlaps no other
 * interval: it takes lane `0` and `laneCount` `1` of its own. An empty
 * list gives an empty result. An interval that is not usable, or a
 * `timeZone` the runtime cannot use, gives `undefined`. The inputs are
 * not mutated.
 *
 * @returns One lane assignment per interval, or `undefined` when the call has no usable answer.
 * @example
 * assignIntervalLanes({
 *     intervals: [
 *         { start: new Date(0), end: new Date(10) },
 *         { start: new Date(5), end: new Date(15) },
 *         { start: new Date(15), end: new Date(20) },
 *     ],
 * }) // [{ lane: 0, laneCount: 2 }, { lane: 1, laneCount: 2 }, { lane: 0, laneCount: 1 }]
 * @see {@link getPeakOverlap} Returns the busiest overlap of the same list.
 * @see {@link findIntervalConflicts} Lists every pair of overlapping intervals.
 * @see {@link doIntervalsOverlap} Reports whether two intervals overlap.
 * @see {@link mergeIntervals} Joins overlapping intervals.
 */
export function assignIntervalLanes(
    input: readonly IntervalInputType[] | AssignIntervalLanesArgumentsType,
): IntervalLaneType[] | undefined {
    const { intervals, timeZone }: AssignIntervalLanesArgumentsType =
        isArgumentsObject(input) ? input : { intervals: input };
    if (!isUsableTimeZoneOption(timeZone)) return undefined;

    const read = readIntervalList({ intervals, timeZone });
    if (read === undefined) return undefined;

    const result: IntervalLaneType[] = read.map(() => ({
        lane: 0,
        laneCount: 1,
    }));
    const byStart = read
        .map(({ start, end }, index): PlacedIntervalType => ({
            index,
            start: start.getTime(),
            end: end.getTime(),
        }))
        .filter(({ start, end }) => end > start)
        .sort(
            (first, second) =>
                first.start - second.start || second.end - first.end,
        );
    // An interval that has ended by a later start was placed before it, so
    // one pass over the ends frees every lane in time.
    const byEnd = [...byStart].sort((first, second) => first.end - second.end);

    const freeLanes: number[] = [];
    let ended = 0;
    let group: IntervalLaneType[] = [];
    let laneCount = 0;
    for (const { index, start } of byStart) {
        while ((byEnd[ended] as PlacedIntervalType).end <= start) {
            const { index: endedIndex } = byEnd[ended] as PlacedIntervalType;
            const { lane } = result[endedIndex] as IntervalLaneType;
            pushLane({ freeLanes, lane });
            ended += 1;
        }

        // Every lane is free again, so nothing before this interval reaches it.
        if (freeLanes.length === laneCount) {
            setLaneCount({ group, laneCount });
            freeLanes.length = 0;
            group = [];
            laneCount = 0;
        }

        const placed = result[index] as IntervalLaneType;
        placed.lane = popLowestLane({ freeLanes }) ?? laneCount;
        laneCount = Math.max(laneCount, placed.lane + 1);
        group.push(placed);
    }

    setLaneCount({ group, laneCount });

    return result;
}

/** Adds a lane to the heap of free lanes. */
function pushLane({
    freeLanes,
    lane,
}: {
    freeLanes: number[];
    lane: number;
}): void {
    let index = freeLanes.length;
    while (index > 0) {
        const parent = (index - 1) >> 1;
        const parentLane = freeLanes[parent] as number;
        if (parentLane <= lane) break;

        freeLanes[index] = parentLane;
        index = parent;
    }

    freeLanes[index] = lane;
}

/** Gives every interval of a group the number of lanes the group uses. */
function setLaneCount({
    group,
    laneCount,
}: {
    group: readonly IntervalLaneType[];
    laneCount: number;
}): void {
    for (const placed of group) placed.laneCount = laneCount;
}

/** Takes the lowest lane from the heap of free lanes, if it has one. */
function popLowestLane({
    freeLanes,
}: {
    freeLanes: number[];
}): number | undefined {
    const lowest = freeLanes[0];
    const last = freeLanes.pop();
    if (last === undefined || freeLanes.length === 0) return lowest;

    let index = 0;
    for (;;) {
        let child = index * 2 + 1;
        if (
            child + 1 < freeLanes.length &&
            (freeLanes[child + 1] as number) < (freeLanes[child] as number)
        ) {
            child += 1;
        }

        if (child >= freeLanes.length || (freeLanes[child] as number) >= last) {
            break;
        }

        freeLanes[index] = freeLanes[child] as number;
        index = child;
    }

    freeLanes[index] = last;

    return lowest;
}
