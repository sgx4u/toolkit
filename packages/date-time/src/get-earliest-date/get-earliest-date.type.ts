import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type GetEarliestDateArgumentsType = TimeZoneOptionsType & {
    /** The dates to search. */
    dates: readonly DateInputType[];
};
