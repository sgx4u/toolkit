import type { IntervalInputType } from "../types/interval.type.js";

export type MergeIntervalsArgumentsType = {
    /** The intervals to combine. */
    intervals: readonly IntervalInputType[];
    /**
     * Whether `[a, b)` and `[b, c)` become one interval.
     *
     * @defaultValue true
     */
    mergeTouching?: boolean;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
