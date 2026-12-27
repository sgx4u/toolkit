import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link getNearestPointOnPath}. */
export type GetNearestPointOnPathArgumentsType = {
    /** The place to snap to the path. */
    coordinate: CoordinateType;
    /** The points of the path in order. */
    path: readonly CoordinateType[];
    /**
     * Unit of the distances in the result.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};

/** The place on a path nearest to another place. */
export type NearestPathPointType = {
    /** The place on the path. */
    coordinate: CoordinateType;
    /** How far the given place is from it. */
    distance: number;
    /** Which step holds it: 0 runs from the first point to the second. */
    segmentIndex: number;
    /** How far along the path it is from the start. */
    distanceAlongPath: number;
};
