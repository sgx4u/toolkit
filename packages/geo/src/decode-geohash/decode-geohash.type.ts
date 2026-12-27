import type { BoundingBoxType, CoordinateType } from "../types/geo.type.js";

/** The cell a geohash names. */
export type DecodedGeohashType = {
    /** Middle of the cell. */
    coordinate: CoordinateType;
    /** Area of the cell. */
    boundingBox: BoundingBoxType;
};
