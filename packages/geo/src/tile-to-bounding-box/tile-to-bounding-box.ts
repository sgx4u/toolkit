import { assertWholeNumber } from "../utils/assert.util.js";
import { readDegrees } from "../utils/sphere.util.js";
import type { TileType } from "../coordinate-to-tile/coordinate-to-tile.type.js";
import type { BoundingBoxType } from "../types/geo.type.js";

/**
 * Gives the box of latitudes and longitudes a Web Mercator map tile covers.
 *
 * @throws {RangeError} When `zoom` is not a whole number from 0 to 30, or `x`
 * or `y` is not a whole number from 0 to `2 ** zoom - 1`.
 * @example
 * tileToBoundingBox({ x: 1, y: 0, zoom: 1 }) // { south: 0, west: 0, north: 85.05112877980659, east: 180 }
 * @see {@link coordinateToTile} Gives the tile of a place.
 */
export function tileToBoundingBox({ x, y, zoom }: TileType): BoundingBoxType {
    const functionName = "tileToBoundingBox";
    assertWholeNumber(zoom, {
        functionName,
        argument: "zoom",
        lower: 0,
        upper: 30,
    });
    const count = 2 ** zoom;
    const range = { functionName, lower: 0, upper: count - 1 };
    assertWholeNumber(x, { ...range, argument: "x" });
    assertWholeNumber(y, { ...range, argument: "y" });

    return {
        south: getRowLatitude(y + 1, count),
        west: (x / count) * 360 - 180,
        north: getRowLatitude(y, count),
        east: ((x + 1) / count) * 360 - 180,
    };
}

/** The latitude of the northern side of a row of `count` rows. */
function getRowLatitude(row: number, count: number): number {
    return readDegrees(Math.atan(Math.sinh(Math.PI * (1 - (2 * row) / count))));
}
