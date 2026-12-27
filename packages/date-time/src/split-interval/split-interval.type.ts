import type { DurationType } from "../types/duration.type.js";
import type { DateInputType } from "../types/date-input.type.js";

export type SplitIntervalArgumentsType = {
    /** The inclusive start of the half-open interval to split. */
    start: DateInputType;
    /** The exclusive end of the half-open interval to split. */
    end: DateInputType;
    /** A positive duration for each piece except the last. */
    step: DurationType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`,
     * `+0530`, or `+05`). A date-only `start` or `end` is midnight in this
     * zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
