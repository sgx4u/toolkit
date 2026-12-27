import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link getDestinationPoint}. */
export type GetDestinationPointArgumentsType = {
    /** Where the trip starts. */
    from: CoordinateType;
    /** Direction at the start, in degrees clockwise from north. */
    bearing: number;
    /** How far to go, in `unit`. 0 or more. */
    distance: number;
    /**
     * Unit of `distance`.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};
