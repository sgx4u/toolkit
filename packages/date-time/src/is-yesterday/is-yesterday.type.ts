import type { DateInputType } from "../types/date-input.type.js";

export type IsYesterdayArgumentsType = {
    /** The date to test. */
    date: DateInputType;
    /**
     * The instant to use instead of the current time.
     *
     * @defaultValue `Date.now()`, read on each call.
     */
    now?: DateInputType;
    /**
     * Zone used to read calendar days.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
