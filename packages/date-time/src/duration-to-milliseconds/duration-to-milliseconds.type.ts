import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type DurationToMillisecondsArgumentsType = TimeZoneOptionsType & {
    /** The duration to measure. */
    duration: DurationType;
    /** The instant used when the duration contains months or years. */
    relativeTo?: DateInputType;
};
