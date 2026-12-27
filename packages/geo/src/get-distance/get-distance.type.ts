import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link getDistance}. */
export type GetDistanceArgumentsType = {
    /** Where the distance starts. */
    from: CoordinateType;
    /** Where it ends. */
    to: CoordinateType;
    /**
     * Unit of the result.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
    /**
     * Measure on the WGS 84 ellipsoid instead of a sphere. It is right to a
     * few millimeters and takes some microseconds more.
     *
     * @defaultValue `false`
     */
    accurate?: boolean;
};
