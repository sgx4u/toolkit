import type { IntervalInputType } from "../types/interval.type.js";

export type GetIntervalGapsArgumentsType = {
    /** The covered intervals. */
    intervals: readonly IntervalInputType[];
    /** A window to measure inside. Omit it to measure between the intervals. */
    within?: IntervalInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
