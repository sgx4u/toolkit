import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type CompareDurationsArgumentsType = TimeZoneOptionsType & {
    /** The first duration. */
    first: DurationType;
    /** The second duration. */
    second: DurationType;
    /** The instant used when either duration has months or years. */
    relativeTo?: DateInputType;
};
