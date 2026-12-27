import type { DateInputType } from "../types/date-input.type.js";

export type FindClosestDateArgumentsType = {
    /** The instant to approach. */
    target: DateInputType;
    /** The dates to search. The array is not reordered. */
    candidates: readonly DateInputType[];
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
