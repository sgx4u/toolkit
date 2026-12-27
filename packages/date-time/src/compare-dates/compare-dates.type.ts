import type { DateInputType } from "../types/date-input.type.js";

export type CompareDatesArgumentsType = {
    /** The first date. */
    first: DateInputType;
    /** The second date. */
    second: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
