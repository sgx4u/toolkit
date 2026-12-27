import type { DateInputType } from "../types/date-input.type.js";

export type GetEarliestDateArgumentsType = {
    /** The dates to search. */
    dates: readonly DateInputType[];
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
