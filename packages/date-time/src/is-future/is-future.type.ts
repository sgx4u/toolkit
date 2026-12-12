import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type IsFutureArgumentsType = TimeZoneOptionsType & {
    /** The date to test. */
    date: DateInputType;
    /** The instant to use instead of the current time. */
    now?: DateInputType;
};
