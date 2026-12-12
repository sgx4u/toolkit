import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type CreateIntervalArgumentsType = TimeZoneOptionsType & {
    /** The first instant, included. */
    start: DateInputType;
    /** The instant where the interval stops, excluded. */
    end: DateInputType;
};
