import type {
    IntervalInputType,
    IntervalType,
} from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** The busiest overlap of a list of intervals. */
export type PeakOverlapType = {
    /** How many intervals are active at the busiest instant. */
    count: number;
    /**
     * Every maximal stretch of time at that count, in order. Empty when
     * `count` is `0`.
     */
    intervals: IntervalType[];
};

export type GetPeakOverlapArgumentsType = TimeZoneOptionsType & {
    /** The intervals to measure. */
    intervals: readonly IntervalInputType[];
};
