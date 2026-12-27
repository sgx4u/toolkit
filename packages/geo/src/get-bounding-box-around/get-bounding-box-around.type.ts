import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link getBoundingBoxAround}. */
export type GetBoundingBoxAroundArgumentsType = {
    /** Centre of the circle. */
    center: CoordinateType;
    /** Radius of the circle, in `unit`. 0 or more. */
    radius: number;
    /**
     * Unit of `radius`.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};
