import type {
    IntervalInputType,
    IntervalType,
} from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** One overlapping pair, by index in the input list. */
export type IntervalConflictType = {
    /** The smaller index. */
    firstIndex: number;
    /** The larger index. */
    secondIndex: number;
    /** The shared half-open interval. */
    overlap: IntervalType;
};

export type FindIntervalConflictsArgumentsType = TimeZoneOptionsType & {
    /** The intervals to compare. */
    intervals: readonly IntervalInputType[];
};
