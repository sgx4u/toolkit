import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";

export type IsWithinNextArgumentsType = {
    /** The date to test. */
    date: DateInputType;
    /** How far ahead to look. It must not be negative. */
    duration: DurationType;
    /**
     * The instant to use instead of the current time.
     *
     * @defaultValue `Date.now()`, read on each call.
     */
    now?: DateInputType;
    /**
     * Zone used when calendar units move the window.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
