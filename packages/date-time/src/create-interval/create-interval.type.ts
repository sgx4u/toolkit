import type { DateInputType } from "../types/date-input.type.js";

export type CreateIntervalArgumentsType = {
    /** The first instant, included. */
    start: DateInputType;
    /** The instant where the interval stops, excluded. */
    end: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
