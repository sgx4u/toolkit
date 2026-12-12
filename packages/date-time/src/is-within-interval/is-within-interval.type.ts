import type { DateInputType } from "../types/date-input.type.js";
import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type IsWithinIntervalArgumentsType = TimeZoneOptionsType & {
    /** The date to test. */
    date: DateInputType;
    /** The half-open interval. */
    interval: IntervalInputType;
};
