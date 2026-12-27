import type { DateInputType } from "../types/date-input.type.js";

export type ClampDateArgumentsType = {
    /** The date to limit. */
    date: DateInputType;
    /** Inclusive start of the range. */
    start: DateInputType;
    /** Inclusive end of the range. */
    end: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
