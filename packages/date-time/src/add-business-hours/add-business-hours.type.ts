import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";

export type AddBusinessHoursArgumentsType = BusinessCalendarType & {
    /** The start instant. */
    date: DateInputType;
    /**
     * Hours, minutes, seconds, or milliseconds of working time. Calendar
     * units are not accepted.
     */
    duration: DurationType;
};
