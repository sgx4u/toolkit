import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";
import type { TimeUnitType } from "../types/time.type.js";

export type RoundDurationArgumentsType = TimeZoneOptionsType & {
    /** The duration to round. */
    duration: DurationType;
    /** The unit the result is rounded to. */
    smallestUnit: TimeUnitType;
    /**
     * `"nearest"` rounds half away from zero. `"down"` moves toward zero.
     * `"up"` moves away from zero.
     *
     * @defaultValue `"nearest"`
     */
    mode?: "nearest" | "down" | "up";
    /** The instant used when the duration contains months or years, or when `smallestUnit` is a calendar unit. */
    relativeTo?: DateInputType;
};
