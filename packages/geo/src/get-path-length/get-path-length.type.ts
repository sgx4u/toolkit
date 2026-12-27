import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link getPathLength}. */
export type GetPathLengthArgumentsType = {
    /** The points of the path in order. */
    path: readonly CoordinateType[];
    /**
     * Unit of the result.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
    /**
     * Measure each step on the WGS 84 ellipsoid instead of a sphere.
     *
     * @defaultValue `false`
     */
    accurate?: boolean;
};
