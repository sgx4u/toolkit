import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type GetPreviousBusinessDayArgumentsType = BusinessCalendarType & {
    /** The date to move from. The calendar day of this date is never returned. */
    date: DateInputType;
};
