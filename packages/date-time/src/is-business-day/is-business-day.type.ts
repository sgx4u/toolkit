import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type IsBusinessDayArgumentsType = BusinessCalendarType & {
    /** The date to test. */
    date: DateInputType;
};
