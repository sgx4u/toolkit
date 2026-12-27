import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link encodeGeohash}. */
export type EncodeGeohashArgumentsType = {
    /** The place to write. */
    coordinate: CoordinateType;
    /**
     * Number of characters, from 1 to 20. 5 is about 5 km, 7 about 150 m and
     * 9 about 5 m.
     *
     * @defaultValue 9
     */
    length?: number;
};
