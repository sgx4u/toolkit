import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link getPointAlongPath}. */
export type GetPointAlongPathArgumentsType = {
    /** The points of the path in order. */
    path: readonly CoordinateType[];
    /**
     * How far from the start, in `unit`. A value below 0 means the start, and
     * one past the length of the path means the end.
     */
    distance: number;
    /**
     * Unit of `distance`.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};

/** A place on a path. */
export type PathPointType = {
    /** Where it is. */
    coordinate: CoordinateType;
    /** Direction of travel there, in degrees clockwise from north. */
    bearing: number;
};
