import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link getGeohashRanges}. */
export type GetGeohashRangesArgumentsType = {
    /** Centre of the circle to search. */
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

/** A range of geohash text, both ends included. */
export type GeohashRangeType = {
    /** Lowest text of the range. */
    start: string;
    /** Highest text of the range, filled with `z` to 20 characters. */
    end: string;
};
