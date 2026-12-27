import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type GetNthBusinessDayOfMonthArgumentsType = BusinessCalendarType & {
    /** A date in the month to search. */
    date: DateInputType;
    /**
     * Which business day. `1` is the first and `-1` is the last.
     */
    occurrence: number;
};
