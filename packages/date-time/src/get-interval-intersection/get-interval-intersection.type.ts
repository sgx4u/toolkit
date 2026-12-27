import type { IntervalInputType } from "../types/interval.type.js";

export type GetIntervalIntersectionArgumentsType = {
    /** The first interval. */
    first: IntervalInputType;
    /** The second interval. */
    second: IntervalInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
