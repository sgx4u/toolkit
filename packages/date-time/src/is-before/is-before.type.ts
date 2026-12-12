import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type IsBeforeArgumentsType = TimeZoneOptionsType & {
    /** The date to test. */
    date: DateInputType;
    /** The date to test against. */
    reference: DateInputType;
};
