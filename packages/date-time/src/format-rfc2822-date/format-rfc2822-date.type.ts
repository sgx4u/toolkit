import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type FormatRfc2822DateArgumentsType = TimeZoneOptionsType & {
    /** The instant to format. */
    date: DateInputType;
};
