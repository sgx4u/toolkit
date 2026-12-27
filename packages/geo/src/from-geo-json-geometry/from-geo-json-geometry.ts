import { isValidCoordinate } from "../is-valid-coordinate/is-valid-coordinate.js";
import type { CoordinateType } from "../types/geo.type.js";
import type { GeoJsonShapeType } from "./from-geo-json-geometry.type.js";

/**
 * Reads a GeoJSON `Point`, `LineString`, `Polygon` or `MultiPolygon` into
 * `{ latitude, longitude }` coordinates.
 *
 * Give it the geometry, such as the `geometry` of a feature. The first ring of
 * a polygon is its outline and the rest are holes, so its `coordinates` go
 * straight into {@link isPointInPolygon} and {@link getPolygonArea}. Those take
 * the shorter way round for an edge over more than 180 degrees of longitude,
 * where GeoJSON takes the longer one. Altitudes are left out. Another type, a
 * line of fewer than two positions, a ring of fewer than three, or a position
 * outside -180 to 180 and -90 to 90 gives `undefined`.
 *
 * @example
 * fromGeoJsonGeometry({ type: "Point", coordinates: [2.2945, 48.8584] }) // { type: "Point", coordinates: { latitude: 48.8584, longitude: 2.2945 } }
 * fromGeoJsonGeometry({ type: "Feature" }) // undefined
 * @see {@link toGeoJsonPolygon} Writes a polygon.
 */
export function fromGeoJsonGeometry(
    geometry: unknown,
): GeoJsonShapeType | undefined {
    if (typeof geometry !== "object" || geometry === null) return undefined;
    const { type, coordinates } = geometry as Record<string, unknown>;
    switch (type) {
        case "Point": {
            const point = readPosition(coordinates);

            return point && { type, coordinates: point };
        }
        case "LineString": {
            const line = readList(coordinates, readPosition, 2);

            return line && { type, coordinates: line };
        }
        case "Polygon": {
            const rings = readRings(coordinates);

            return rings && { type, coordinates: rings };
        }
        case "MultiPolygon": {
            const polygons = readList(coordinates, readRings, 0);

            return polygons && { type, coordinates: polygons };
        }
        default:
            return undefined;
    }
}

/** Reads a `[longitude, latitude]` position. */
function readPosition(position: unknown): CoordinateType | undefined {
    if (!Array.isArray(position)) return undefined;
    const [longitude, latitude] = position as unknown[];
    const coordinate = { latitude, longitude };

    return isValidCoordinate(coordinate) ? coordinate : undefined;
}

/** Reads every entry of a list, or `undefined` when one cannot be read. */
function readList<Value>(
    list: unknown,
    read: (entry: unknown) => Value | undefined,
    fewest: number,
): Value[] | undefined {
    if (!Array.isArray(list) || list.length < fewest) return undefined;
    const values: Value[] = [];
    for (const entry of list) {
        const value = read(entry);
        if (value === undefined) return undefined;
        values.push(value);
    }

    return values;
}

/** Reads the rings of one polygon. */
function readRings(rings: unknown): CoordinateType[][] | undefined {
    return readList(rings, (ring) => readList(ring, readPosition, 3), 1);
}
