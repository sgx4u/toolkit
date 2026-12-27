import type { DateInputType } from "../types/date-input.type.js";

export type SortDatesArgumentsType = {
    /** The dates to sort. */
    dates: readonly DateInputType[];
    /**
     * Oldest first, or newest first.
     *
     * @defaultValue `"ascending"`
     */
    order?: "ascending" | "descending";
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
