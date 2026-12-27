import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link encodePolyline}. */
export type EncodePolylineArgumentsType = {
    /** The points of the path in order. */
    path: readonly CoordinateType[];
    /**
     * Decimal places kept, from 0 to 10. Google Maps uses 5; OSRM and Valhalla
     * often use 6.
     *
     * @defaultValue 5
     */
    precision?: number;
};
