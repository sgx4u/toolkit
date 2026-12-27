import { readCoordinate } from "../utils/assert.util.js";
import { measureItems } from "../utils/item.util.js";
import type {
    FindNearestArgumentsType,
    ItemDistanceType,
} from "./find-nearest.type.js";

/**
 * Finds the item nearest to a place, with its distance.
 *
 * Distances are great-circle distances. Of equally near items the first one
 * wins. No items give `undefined`.
 *
 * @throws {RangeError} When the place or the coordinate of an item is not a
 * coordinate.
 * @example
 * findNearest({ items: [{ name: "Pune", latitude: 18.52, longitude: 73.86 }, { name: "Goa", latitude: 15.3, longitude: 74.12 }], coordinate: { latitude: 19.08, longitude: 72.88 }, getCoordinate: (city) => city, unit: "kilometer" }) // { item: { name: "Pune", latitude: 18.52, longitude: 73.86 }, distance: 120.49391932064073 }
 * @see {@link sortByDistance} Gives every item, nearest first.
 */
export function findNearest<Item>({
    items,
    coordinate,
    getCoordinate,
    unit = "meter",
}: FindNearestArgumentsType<Item>): ItemDistanceType<Item> | undefined {
    const functionName = "findNearest";
    const from = readCoordinate(coordinate, {
        functionName,
        argument: "coordinate",
    });
    let nearest: ItemDistanceType<Item> | undefined;
    for (const measured of measureItems(items, {
        functionName,
        from,
        getCoordinate,
        unit,
    })) {
        if (!nearest || measured.distance < nearest.distance) {
            nearest = measured;
        }
    }

    return nearest;
}
