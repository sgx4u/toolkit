import type { DateInputType } from "../types/date-input.type.js";
import type { SunLocationType } from "../types/astronomy.type.js";

export type GetSunPositionArgumentsType = {
    /**
     * The instant, as a `Date`, a timestamp, or a date string. A date-only
     * string is midnight in the system time zone.
     */
    date: DateInputType;
    /**
     * The place on Earth in degrees: `latitude` from -90 to 90 and `longitude`
     * from -180 to 180. North and east are positive.
     */
    location: SunLocationType;
};

/** Where the sun is in the sky, in degrees. */
export type SunPositionType = {
    /** Angle of the centre of the sun above the horizon, from -90 to 90. Negative is below it. */
    altitude: number;
    /** Compass direction of the sun, from 0 to 360, clockwise from north: 90 is east. */
    azimuth: number;
};
