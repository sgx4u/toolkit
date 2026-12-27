import type { DateInputType } from "../types/date-input.type.js";

export type ToDateArgumentsType = {
    /** A `Date`, a millisecond timestamp, or a strict date string. */
    date: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`). Used for a `YYYY-MM-DD` string.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
