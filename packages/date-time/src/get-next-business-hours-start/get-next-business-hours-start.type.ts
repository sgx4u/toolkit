import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type GetNextBusinessHoursStartArgumentsType = BusinessCalendarType & {
    /** The date to measure from. */
    date: DateInputType;
};
