import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeUnitType } from "../types/time.type.js";

export type GetIntervalDurationArgumentsType = {
    /** The half-open interval. */
    interval: IntervalInputType;
    /**
     * The largest unit in the result. Weeks appear only when this is
     * `"week"`.
     *
     * @defaultValue "day"
     */
    largestUnit?: TimeUnitType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`,
     * `+0530`, or `+05`). Calendar units are counted in this zone, and a
     * date-only `start` or `end` is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
