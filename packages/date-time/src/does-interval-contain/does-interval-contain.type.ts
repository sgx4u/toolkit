import type { IntervalInputType } from "../types/interval.type.js";

export type DoesIntervalContainArgumentsType = {
    /** The interval that may contain `inner`. */
    outer: IntervalInputType;
    /** The interval that may lie inside `outer`. */
    inner: IntervalInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset. A date-only side
     * is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
