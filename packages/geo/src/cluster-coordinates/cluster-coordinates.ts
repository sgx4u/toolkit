import { readItems } from "../utils/item.util.js";
import { projectMercator } from "../utils/mercator.util.js";
import { getMeanCoordinate } from "../utils/sphere.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type {
    ClusterCoordinatesArgumentsType,
    CoordinateClusterType,
} from "./cluster-coordinates.type.js";

/**
 * Groups nearby items by a grid on the screen, so a map can show one marker
 * with a count instead of many on top of each other.
 *
 * The grid is laid over the Web Mercator map at the zoom level, so its cells
 * are squares on screen. Items in the same cell make one cluster; two close
 * items on either side of a cell line, or of the antimeridian, stay apart.
 * Clusters come in the order of their first item.
 *
 * @throws {RangeError} When the coordinate of an item is not a coordinate,
 * `zoom` is not from 0 to 30 or `cellSize` is not a finite number of 1 or more.
 * @example
 * clusterCoordinates({ items: [{ latitude: 10, longitude: 10 }, { latitude: 10, longitude: 10 }], getCoordinate: (marker) => marker, zoom: 5 }) // [{ coordinate: { latitude: 10, longitude: 9.999999999999998 }, items: [{ latitude: 10, longitude: 10 }, { latitude: 10, longitude: 10 }] }]
 * @see {@link coordinateToTile} Gives the map tile of a place.
 */
export function clusterCoordinates<Item>({
    items,
    getCoordinate,
    zoom,
    cellSize = 60,
}: ClusterCoordinatesArgumentsType<Item>): CoordinateClusterType<Item>[] {
    const functionName = "clusterCoordinates";
    if (!(zoom >= 0 && zoom <= 30)) {
        throw new RangeError(
            `${functionName}: zoom must be from 0 to 30, received ${String(zoom)}`,
        );
    }
    if (!(Number.isFinite(cellSize) && cellSize >= 1)) {
        throw new RangeError(
            `${functionName}: cellSize must be a finite number of 1 or more, received ${String(cellSize)}`,
        );
    }

    const cells = new Map<
        string,
        { items: Item[]; coordinates: CoordinateType[] }
    >();
    const perWorld = (256 * 2 ** zoom) / cellSize;
    for (const { item, coordinate } of readItems(items, {
        functionName,
        getCoordinate,
    })) {
        // 180 and -180 are one meridian.
        const { longitude } = coordinate;
        const { x, y } = projectMercator({
            latitude: coordinate.latitude,
            longitude: longitude === 180 ? -180 : longitude,
        });
        // The south edge of the map belongs to the last row.
        const row = Math.min(Math.ceil(perWorld) - 1, Math.floor(y * perWorld));
        const key = `${Math.floor(x * perWorld)}:${row}`;
        const cell = cells.get(key);
        if (cell) {
            cell.items.push(item);
            cell.coordinates.push(coordinate);
        } else {
            cells.set(key, { items: [item], coordinates: [coordinate] });
        }
    }

    return Array.from(cells.values(), (cell) => ({
        // Places of a very large cell can cancel out: then the first one is used.
        coordinate: getMeanCoordinate(cell.coordinates) ?? cell.coordinates[0]!,
        items: cell.items,
    }));
}
