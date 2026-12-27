import type { DateInputType } from "../types/date-input.type.js";
import type { SunLocationType } from "../types/astronomy.type.js";

export type GetSunTimesArgumentsType = {
    /**
     * The civil day to measure, as a `Date`, a timestamp, or a date string.
     * A date-only string is midnight in `timeZone`.
     */
    date: DateInputType;
    /**
     * The place on Earth in degrees: `latitude` from -90 to 90 and `longitude`
     * from -180 to 180. North and east are positive.
     */
    location: SunLocationType;
    /**
     * The time zone of that civil day. The events returned are those of the
     * solar day whose noon is nearest to local noon of that civil day, so a
     * zone far from the longitude, such as `Pacific/Apia`, still gets the
     * events of its own day.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
