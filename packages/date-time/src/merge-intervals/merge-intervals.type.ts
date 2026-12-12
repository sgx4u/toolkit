import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type MergeIntervalsArgumentsType = TimeZoneOptionsType & {
    /** The intervals to combine. */
    intervals: readonly IntervalInputType[];
    /**
     * Whether `[a, b)` and `[b, c)` become one interval.
     *
     * @defaultValue `true`
     */
    mergeTouching?: boolean;
};
