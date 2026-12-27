import type { DateInputType } from "../types/date-input.type.js";
import type { IntervalInputType } from "../types/interval.type.js";

export type IsWithinIntervalArgumentsType = {
    /** The date to test. */
    date: DateInputType;
    /** The half-open interval. */
    interval: IntervalInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
