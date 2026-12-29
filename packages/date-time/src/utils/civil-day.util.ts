import type { TimeOfDayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { millisecondOfDay as readMillisecondOfDay } from "./gregorian.util.js";
import {
    maximumZoneCacheSize,
    offsetMillisecondsAt,
    parseFixedOffsetMinutes,
} from "./time-zone.util.js";

/** Every day that the range of `Date` touches in any zone is at most this far from day `0`. */
export const maximumDayNumber = 100_000_001;
const gridDays = 2;
const millisecondsPerMinute = 60_000;

/** A daily window with its bounds read. */
export type ParsedRangeType = {
    start: TimeOfDayType;
    end: TimeOfDayType;
    /** `true` when the end is not after the start, so the window continues past midnight. */
    overnight: boolean;
};

/** A run of open time, `[start, end)`, in epoch milliseconds. */
export type SpanType = { start: number; end: number };

/** Civil days of one zone, counted from 1970-01-01 as day `0`. */
export type DayClockType = {
    /** The civil day an instant falls on and how far into it the instant is. */
    localOf: (argumentsObject: { epochMilliseconds: number }) => {
        day: number;
        millisecondOfDay: number;
    };
    /** The civil day an instant falls on. */
    dayOf: (argumentsObject: { epochMilliseconds: number }) => number;
    /** The first instant of a civil day. */
    startOf: (argumentsObject: { day: number }) => number;
    /**
     * The instant a wall time is reached on a civil day. A repeated time is
     * its earlier instant and a skipped time is the instant the gap ends.
     */
    wall: (argumentsObject: {
        day: number;
        millisecondOfDay: number;
        /** Move a skipped time forward by the gap, as `addDuration` does, instead of to the end of the gap. */
        shiftSkipped?: boolean;
    }) => number;
    /** The same, for a time of day. */
    wallTime: (argumentsObject: { day: number; time: TimeOfDayType }) => number;
};

/**
 * Converts civil days to instants in a zone.
 *
 * The zone is read as stretches of one UTC offset. Offsets are sampled every
 * two days, which is shorter than the six days of the shortest pair of
 * changes in the zone database, and a change between two samples is found
 * by bisection once per process. After that, a day is plain arithmetic, so a
 * distant day costs no more than a near one.
 */
export function createDayClock({
    timeZone,
}: {
    timeZone: string;
}): DayClockType {
    const fixedMinutes = parseFixedOffsetMinutes(timeZone);
    const fixedStretches =
        fixedMinutes === undefined
            ? undefined
            : [
                  {
                      from: Number.NEGATIVE_INFINITY,
                      offset: Math.round(fixedMinutes * millisecondsPerMinute),
                  },
              ];
    const { sampledOffsets, changesByCell, stretchesByBlock } =
        zoneCache(timeZone);

    /** The offset of the zone at an instant, in whole milliseconds. */
    function offsetAt(epochMilliseconds: number): number {
        return Math.round(
            offsetMillisecondsAt({ epochMilliseconds, timeZone }),
        );
    }

    /** The offset at grid point `point`, which is day `2 * point - 1`. */
    function offsetAtPoint(point: number): number {
        let offset = sampledOffsets.get(point);
        if (offset === undefined) {
            offset = offsetAt((gridDays * point - 1) * MILLISECONDS_PER_DAY);
            sampledOffsets.set(point, offset);
        }

        return offset;
    }

    /** The offset changes between grid points `cell` and `cell + 1`. */
    function changesInCell(cell: number): OffsetChangeType[] {
        let changes = changesByCell.get(cell);
        if (changes === undefined) {
            changes = [];
            let low = (gridDays * cell - 1) * MILLISECONDS_PER_DAY;
            let offset = offsetAtPoint(cell);
            const high = (gridDays * (cell + 1) - 1) * MILLISECONDS_PER_DAY;
            while (offset !== offsetAtPoint(cell + 1) && changes.length < 4) {
                let upper = high;
                while (upper - low > 1) {
                    const middle = low + Math.floor((upper - low) / 2);
                    if (offsetAt(middle) === offset) {
                        low = middle;
                    } else {
                        upper = middle;
                    }
                }

                offset = offsetAt(upper);
                changes.push({ at: upper, offset });
                low = upper;
            }

            changesByCell.set(cell, changes);
        }

        return changes;
    }

    /** The stretches of one offset that cover the two days of a block. */
    function stretchesOf(day: number): OffsetStretchType[] {
        if (fixedStretches !== undefined) return fixedStretches;

        // No offset changes outside the range of `Date`, and a day number past
        // 2 ** 53 could not be counted up.
        const block = Math.floor(
            Math.min(Math.max(day, -maximumDayNumber), maximumDayNumber) /
                gridDays,
        );
        let stretches = stretchesByBlock.get(block);
        if (stretches === undefined) {
            stretches = [
                {
                    from: Number.NEGATIVE_INFINITY,
                    offset: offsetAtPoint(block),
                },
            ];
            for (let cell = block; cell < block + 2; cell += 1) {
                for (const change of changesInCell(cell)) {
                    stretches.push({ from: change.at, offset: change.offset });
                }
            }

            stretchesByBlock.set(block, stretches);
        }

        return stretches;
    }

    /** The instant a wall time is reached on a day, the earlier one when it repeats. */
    function wall({
        day,
        millisecondOfDay,
        shiftSkipped = false,
    }: {
        day: number;
        millisecondOfDay: number;
        shiftSkipped?: boolean;
    }): number {
        const stretches = stretchesOf(day);
        const wallClock = day * MILLISECONDS_PER_DAY + millisecondOfDay;
        // A skipped time, read with the offset from before the gap.
        const shifted = wallClock - (stretches[0] as OffsetStretchType).offset;
        if (stretches.length === 1) return shifted;

        let skipped = shifted;
        for (const [index, stretch] of stretches.entries()) {
            const until =
                stretches[index + 1]?.from ?? Number.POSITIVE_INFINITY;
            const instant = wallClock - stretch.offset;
            if (instant >= stretch.from && instant < until) return instant;
            if (instant >= until) skipped = until;
        }

        return shiftSkipped ? shifted : skipped;
    }

    /** The day number and the time of day the zone shows at an instant. */
    function localOf({ epochMilliseconds }: { epochMilliseconds: number }): {
        day: number;
        millisecondOfDay: number;
    } {
        const stretches = stretchesOf(
            Math.floor(epochMilliseconds / MILLISECONDS_PER_DAY),
        );
        let offset = (stretches[0] as OffsetStretchType).offset;
        for (const stretch of stretches) {
            if (stretch.from <= epochMilliseconds) offset = stretch.offset;
        }

        const local = epochMilliseconds + offset;
        const day = Math.floor(local / MILLISECONDS_PER_DAY);

        return { day, millisecondOfDay: local - day * MILLISECONDS_PER_DAY };
    }

    return {
        localOf,
        dayOf: ({ epochMilliseconds }) => localOf({ epochMilliseconds }).day,
        startOf: ({ day }) => wall({ day, millisecondOfDay: 0 }),
        wall,
        wallTime: ({ day, time }) =>
            wall({
                day,
                millisecondOfDay: readMillisecondOfDay(time),
            }),
    };
}

/** What is known about one zone, kept for the life of the process. */
type ZoneCacheType = {
    sampledOffsets: Map<number, number>;
    changesByCell: Map<number, OffsetChangeType[]>;
    stretchesByBlock: Map<number, OffsetStretchType[]>;
};

const zoneCaches = /* @__PURE__ */ new Map<string, ZoneCacheType>();
const maximumCachedBlocks = 200_000;

/** The cache of a zone, emptied when it holds too much. */
function zoneCache(timeZone: string): ZoneCacheType {
    let cache = zoneCaches.get(timeZone);
    if (
        cache === undefined ||
        cache.stretchesByBlock.size > maximumCachedBlocks
    ) {
        cache = {
            sampledOffsets: new Map(),
            changesByCell: new Map(),
            stretchesByBlock: new Map(),
        };
        if (zoneCaches.size >= maximumZoneCacheSize) zoneCaches.clear();
        zoneCaches.set(timeZone, cache);
    }

    return cache;
}

/** A UTC offset that starts at `from` and lasts until the next stretch. */
type OffsetStretchType = { from: number; offset: number };

/** The instant the offset changes and the offset after it. */
type OffsetChangeType = { at: number; offset: number };

/**
 * The open time of one daily window that starts on a civil day.
 *
 * A window that continues past midnight runs to its end on the next day,
 * or stops at midnight when the next day is closed.
 *
 * @returns The span, or `undefined` when a clock change leaves it empty.
 */
export function rangeSpanOnDay({
    clock,
    day,
    range,
    nextDayOpen,
}: {
    clock: DayClockType;
    day: number;
    range: ParsedRangeType;
    nextDayOpen: boolean;
}): SpanType | undefined {
    const start = clock.wallTime({ day, time: range.start });
    let end: number;
    if (!range.overnight) {
        end = clock.wallTime({ day, time: range.end });
    } else if (nextDayOpen) {
        end = clock.wallTime({ day: day + 1, time: range.end });
    } else {
        end = clock.startOf({ day: day + 1 });
    }

    return end > start ? { start, end } : undefined;
}
