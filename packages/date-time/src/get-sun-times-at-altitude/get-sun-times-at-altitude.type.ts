import type { GetSunTimesArgumentsType } from "../get-sun-times/get-sun-times.type.js";

export type GetSunTimesAtAltitudeArgumentsType = GetSunTimesArgumentsType & {
    /**
     * Angle of the centre of the sun above the horizon in degrees, from -90 to
     * 90. Negative is below it.
     */
    altitude: number;
};

/** When the sun passes an altitude on its way up and on its way down. */
export type SunTimesAtAltitudeType = {
    /** The moment before solar noon. Absent when the sun does not cross the altitude then. */
    rising?: Date;
    /** The moment after solar noon. Absent when the sun does not cross the altitude then. */
    setting?: Date;
};
