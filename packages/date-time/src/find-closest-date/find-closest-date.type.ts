import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type FindClosestDateArgumentsType = TimeZoneOptionsType & {
    /** The instant to approach. */
    target: DateInputType;
    /** The array is not reordered. */
    candidates: readonly DateInputType[];
};
