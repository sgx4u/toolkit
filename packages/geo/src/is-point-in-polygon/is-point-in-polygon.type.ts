import type { CoordinateType, PolygonType } from "../types/geo.type.js";

/** Arguments of {@link isPointInPolygon}. */
export type IsPointInPolygonArgumentsType = {
    /** The place to test. */
    coordinate: CoordinateType;
    /**
     * A ring of corners, a list of rings (the outline and then its holes), or a
     * list of such polygons.
     */
    polygon: PolygonType;
};
