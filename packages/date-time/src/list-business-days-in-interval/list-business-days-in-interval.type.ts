import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type ListBusinessDaysInIntervalArgumentsType = BusinessCalendarType & {
    /** The inclusive start of the half-open interval. */
    start: DateInputType;
    /** The exclusive end of the half-open interval. */
    end: DateInputType;
};
