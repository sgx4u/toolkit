import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type FormatIsoDateArgumentsType = TimeZoneOptionsType & {
    /** The instant to format. */
    date: DateInputType;
};
