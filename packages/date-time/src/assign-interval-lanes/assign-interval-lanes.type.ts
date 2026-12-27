import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** The lane of one interval on a calendar day view. */
export type IntervalLaneType = {
    /** The lane, from `0`. Overlapping intervals never share a lane. */
    lane: number;
    /**
     * The number of lanes of the connected group this interval belongs to.
     * Every interval of that group has the same value.
     */
    laneCount: number;
};

export type AssignIntervalLanesArgumentsType = TimeZoneOptionsType & {
    /** The intervals to place, in the order the result follows. */
    intervals: readonly IntervalInputType[];
};
