import { getCellBox, readCell } from "../utils/geohash.util.js";
import type { DecodedGeohashType } from "./decode-geohash.type.js";

/**
 * Reads a geohash as the middle and the box of its cell.
 *
 * Letters of either case are read. Text that is empty, longer than 20
 * characters or holds a character that is not a geohash digit (`a`, `i`, `l`
 * and `o` are not) gives `undefined`.
 *
 * @example
 * decodeGeohash("ezs42") // { coordinate: { latitude: 42.60498046875, longitude: -5.60302734375 }, boundingBox: { south: 42.5830078125, west: -5.625, north: 42.626953125, east: -5.5810546875 } }
 * @see {@link encodeGeohash} Writes a geohash.
 * @see {@link getGeohashNeighbors} Gives the cells around it.
 */
export function decodeGeohash(geohash: string): DecodedGeohashType | undefined {
    const cell = readCell(geohash);
    if (!cell) return undefined;
    const boundingBox = getCellBox(cell);

    return {
        coordinate: {
            latitude: (boundingBox.south + boundingBox.north) / 2,
            longitude: (boundingBox.west + boundingBox.east) / 2,
        },
        boundingBox,
    };
}
