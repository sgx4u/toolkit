import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type SortDatesArgumentsType = TimeZoneOptionsType & {
    /** The dates to sort. */
    dates: readonly DateInputType[];
    /**
     * Oldest first, or newest first.
     *
     * @defaultValue `"ascending"`
     */
    order?: "ascending" | "descending";
};
