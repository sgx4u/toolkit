import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type GetIsoWeekYearArgumentsType = TimeZoneOptionsType & {
    /** The date to read. */
    date: DateInputType;
};
