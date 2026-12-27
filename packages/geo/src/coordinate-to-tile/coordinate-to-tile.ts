import { assertWholeNumber, readCoordinate } from "../utils/assert.util.js";
import { projectMercator } from "../utils/mercator.util.js";
import type {
    CoordinateToTileArgumentsType,
    TileType,
} from "./coordinate-to-tile.type.js";

/**
 * Gives the Web Mercator map tile that holds a place, the numbering of
 * OpenStreetMap and Google Maps.
 *
 * The map ends at about ±85.05 degrees of latitude; a place beyond gets the
 * tile at that edge, and longitude 180 gets the last column.
 *
 * @throws {RangeError} When the place is not a coordinate or `zoom` is not a
 * whole number from 0 to 30.
 * @example
 * coordinateToTile({ coordinate: { latitude: 51.5074, longitude: -0.1278 }, zoom: 10 }) // { x: 511, y: 340, zoom: 10 }
 * @see {@link tileToBoundingBox} Gives the area of a tile.
 */
export function coordinateToTile({
    coordinate,
    zoom,
}: CoordinateToTileArgumentsType): TileType {
    const functionName = "coordinateToTile";
    const point = readCoordinate(coordinate, {
        functionName,
        argument: "coordinate",
    });
    assertWholeNumber(zoom, {
        functionName,
        argument: "zoom",
        lower: 0,
        upper: 30,
    });
    const { x, y } = projectMercator(point);
    const count = 2 ** zoom;

    return {
        x: Math.min(count - 1, Math.floor(x * count)),
        y: Math.min(count - 1, Math.floor(y * count)),
        zoom,
    };
}
