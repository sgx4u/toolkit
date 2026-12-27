import type { UpsertByKeyArgumentsType } from "./upsert-by-key.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Merges incoming items into an array by key.
 *
 * Incoming items are applied from left to right. A match replaces the first
 * result item with that key, in place. An incoming item whose key is not in
 * the result is appended. Later items of `array` that share a key with an
 * earlier item stay as they are, because only the first is replaced. When two
 * incoming items share a key, the later one is applied to the result of the
 * earlier one. `merge` receives the current result item and the incoming item.
 * An empty `items` list gives a shallow copy of `array`. The inputs are not
 * mutated, and the result is a new array.
 *
 * @example
 * upsertByKey({
 *     array: [{ id: 1, name: "Ann" }, { id: 2, name: "Bo" }],
 *     items: [{ id: 2, name: "Bea" }, { id: 3, name: "Cy" }],
 *     by: "id",
 * })
 * // [{ id: 1, name: "Ann" }, { id: 2, name: "Bea" }, { id: 3, name: "Cy" }]
 * @see {@link indexBy} Keeps one item for each key, without merging two arrays.
 * @see {@link diffArraysByKey} Reports how two arrays differ by key.
 * @see {@link getUniqueItemsBy} Drops later items that share a key.
 */
export function upsertByKey<Item>({
    array,
    items,
    by,
    merge,
}: UpsertByKeyArgumentsType<Item>): Item[] {
    const readKey = resolveIteratee(by);
    const result = array.slice();
    const indexByKey = new Map<unknown, number>();
    for (let index = 0; index < array.length; index += 1) {
        const key = readKey(array[index] as Item, index, array);
        if (!indexByKey.has(key)) indexByKey.set(key, index);
    }

    for (let index = 0; index < items.length; index += 1) {
        const incoming = items[index] as Item;
        const key = readKey(incoming, index, items);
        const existingIndex = indexByKey.get(key);
        if (existingIndex === undefined) {
            indexByKey.set(key, result.length);
            result.push(incoming);
            continue;
        }

        const existing = result[existingIndex] as Item;
        result[existingIndex] =
            merge === undefined ? incoming : merge(existing, incoming);
    }

    return result;
}
