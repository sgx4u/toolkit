import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type IsWithinBusinessHoursArgumentsType = BusinessCalendarType & {
    /** The date to test. */
    date: DateInputType;
};
