import type { IntervalInputType } from "../types/interval.type.js";

export type DivideIntervalArgumentsType = {
    /** The interval to divide. */
    interval: IntervalInputType;
    /**
     * How many parts to make. A whole number from 1 through 100000.
     */
    partCount: number;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
