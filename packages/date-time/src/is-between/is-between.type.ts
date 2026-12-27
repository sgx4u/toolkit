import type { DateInputType } from "../types/date-input.type.js";

export type IsBetweenArgumentsType = {
    /** The date to test. */
    date: DateInputType;
    /** One end of the range. */
    start: DateInputType;
    /** The other end of the range. */
    end: DateInputType;
    /**
     * Whether the start instant itself counts.
     *
     * @defaultValue `true`
     */
    includeStart?: boolean;
    /**
     * Whether the end instant itself counts.
     *
     * @defaultValue `true`
     */
    includeEnd?: boolean;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
