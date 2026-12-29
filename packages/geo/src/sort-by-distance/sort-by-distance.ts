import { assertLength, readCoordinate } from "../utils/assert.util.js";
import { measureItems } from "../utils/item.util.js";
import type { ItemDistanceType } from "../find-nearest/find-nearest.type.js";
import type { SortByDistanceArgumentsType } from "./sort-by-distance.type.js";

/**
 * Orders items by their distance from a place, nearest first, and gives each
 * with its distance.
 *
 * Equally near items stay in their order. The given list is not changed.
 *
 * @throws {RangeError} When the place or the coordinate of an item is not a
 * coordinate, or `maximumDistance` is not a finite number of 0 or more.
 * @example
 * sortByDistance({ items: ["far", "near"], coordinate: { latitude: 0, longitude: 0 }, getCoordinate: (name) => ({ latitude: 0, longitude: name === "far" ? 2 : 1 }), maximumDistance: 150, unit: "kilometer" }) // [{ item: "near", distance: 111.1950802335329 }]
 * @see {@link findNearest} Gives only the nearest item.
 */
export function sortByDistance<Item>({
    items,
    coordinate,
    getCoordinate,
    maximumDistance,
    unit = "meter",
}: SortByDistanceArgumentsType<Item>): ItemDistanceType<Item>[] {
    const functionName = "sortByDistance";
    const from = readCoordinate(coordinate, {
        functionName,
        argument: "coordinate",
    });
    if (maximumDistance !== undefined) {
        assertLength(maximumDistance, {
            functionName,
            argument: "maximumDistance",
        });
    }

    const measured = measureItems(items, {
        functionName,
        from,
        getCoordinate,
        unit,
    });
    const within =
        maximumDistance === undefined
            ? measured
            : measured.filter(({ distance }) => distance <= maximumDistance);

    return within.sort((first, second) => first.distance - second.distance);
}
