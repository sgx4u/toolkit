import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type IsSameInstantArgumentsType = TimeZoneOptionsType & {
    /** The first date. */
    first: DateInputType;
    /** The second date. */
    second: DateInputType;
};
