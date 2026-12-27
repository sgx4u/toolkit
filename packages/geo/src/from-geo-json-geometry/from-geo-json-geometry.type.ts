import type { CoordinateType } from "../types/geo.type.js";

/** A GeoJSON geometry read into named coordinates. */
export type GeoJsonShapeType =
    | { type: "Point"; coordinates: CoordinateType }
    | { type: "LineString"; coordinates: CoordinateType[] }
    | { type: "Polygon"; coordinates: CoordinateType[][] }
    | { type: "MultiPolygon"; coordinates: CoordinateType[][][] };
