import type { DateInputType } from "../types/date-input.type.js";
import type { IntervalInputType } from "../types/interval.type.js";

export type SubtractIntervalsArgumentsType = {
    /** The inclusive start of the interval to cut. */
    start: DateInputType;
    /** The exclusive end of the interval to cut. */
    end: DateInputType;
    /** The intervals to take away. */
    removed: readonly IntervalInputType[];
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
