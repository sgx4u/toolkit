import type { TimeZoneOptionsType } from "../types/options.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { TimeUnitType } from "../types/time.type.js";

/** How far a duration is balanced. */
export type NormalizeDurationOptionsType = TimeZoneOptionsType & {
    /**
     * The largest unit the clock fields may carry into. Months and years are
     * not created unless `relativeTo` is set.
     *
     * @defaultValue `"year"` with `relativeTo`, otherwise `"day"`
     */
    largestUnit?: TimeUnitType;
    /** The instant used when balancing on the calendar. Without it, a day is 24 hours and months and years are left unchanged. */
    relativeTo?: DateInputType;
};

export type NormalizeDurationArgumentsType = NormalizeDurationOptionsType & {
    /** The duration to balance. */
    duration: DurationType;
};
