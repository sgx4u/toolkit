import type { IntervalInputType } from "../types/interval.type.js";

/** How touching endpoints are counted. */
export type DoIntervalsOverlapOptionsType = {
    /**
     * When `true`, an endpoint touch counts as overlap.
     *
     * @defaultValue false
     */
    countTouchingAsOverlap?: boolean;
};

export type DoIntervalsOverlapArgumentsType = DoIntervalsOverlapOptionsType & {
    /** The first interval. */
    first: IntervalInputType;
    /** The second interval. */
    second: IntervalInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only
     * string is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
