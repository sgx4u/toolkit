import type { BusinessCalendarType } from "../types/business.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type DifferenceInBusinessDaysArgumentsType = BusinessCalendarType & {
    /** The end date. Its calendar day is excluded from the count. */
    later: DateInputType;
    /** The start date. Its calendar day is included when it is a business day. */
    earlier: DateInputType;
};
