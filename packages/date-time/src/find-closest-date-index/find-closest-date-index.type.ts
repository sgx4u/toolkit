import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type FindClosestDateIndexArgumentsType = TimeZoneOptionsType & {
    /** The instant to approach. */
    target: DateInputType;
    /** The dates to search. */
    candidates: readonly DateInputType[];
};
