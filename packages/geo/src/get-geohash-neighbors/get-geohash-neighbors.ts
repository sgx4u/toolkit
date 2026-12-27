import { getGridSize, readCell, writeCell } from "../utils/geohash.util.js";
import type { GeohashNeighborsType } from "./get-geohash-neighbors.type.js";

/**
 * Gives the eight geohashes around a geohash, of the same length.
 *
 * East and west wrap over the antimeridian. A cell at a pole has no cells
 * beyond it. Text that is not a geohash of up to 20 characters gives
 * `undefined`.
 *
 * @example
 * getGeohashNeighbors("ezs42") // { north: "ezs48", northEast: "ezs49", east: "ezs43", southEast: "ezs41", south: "ezs40", southWest: "ezefp", west: "ezefr", northWest: "ezefx" }
 * @see {@link encodeGeohash} Writes the geohash of a place.
 */
export function getGeohashNeighbors(
    geohash: string,
): GeohashNeighborsType | undefined {
    const cell = readCell(geohash);
    if (!cell) return undefined;
    const { x, y, length } = cell;
    const { columns, rows } = getGridSize(length);
    const east = (x + 1) % columns;
    const west = (x - 1 + columns) % columns;
    const writeNorth = (column: number): string | undefined =>
        y + 1 < rows ? writeCell({ x: column, y: y + 1, length }) : undefined;
    const writeSouth = (column: number): string | undefined =>
        y > 0 ? writeCell({ x: column, y: y - 1, length }) : undefined;

    return {
        north: writeNorth(x),
        northEast: writeNorth(east),
        east: writeCell({ x: east, y, length }),
        southEast: writeSouth(east),
        south: writeSouth(x),
        southWest: writeSouth(west),
        west: writeCell({ x: west, y, length }),
        northWest: writeNorth(west),
    };
}
