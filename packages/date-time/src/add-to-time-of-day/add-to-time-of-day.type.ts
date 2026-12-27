import type { DurationType } from "../types/duration.type.js";
import type { TimeOfDayType } from "../types/time.type.js";

export type AddToTimeOfDayArgumentsType = {
    /** The starting time. */
    time: TimeOfDayType;
    /** Clock fields may be fractional in the smallest unit. */
    duration: DurationType;
};
