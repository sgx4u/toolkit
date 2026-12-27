/** A GeoJSON position: longitude, then latitude. */
export type GeoJsonPositionType = [longitude: number, latitude: number];

/** A GeoJSON geometry of an area. */
export type GeoJsonPolygonType =
    | { type: "Polygon"; coordinates: GeoJsonPositionType[][] }
    | { type: "MultiPolygon"; coordinates: GeoJsonPositionType[][][] };
