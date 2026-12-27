import type { OrderByKeysArgumentsType } from "./order-by-keys.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Returns one item per key, in the order of `keys`.
 *
 * Each entry is the item whose key equals that key, or `undefined` when none
 * does. Keys compare with SameValueZero, so `1` and `"1"` stay distinct. When
 * two items share a key, the last one wins, as the default of `indexBy`. A
 * repeated key in `keys` repeats its item. An empty `keys` gives `[]`. The
 * lookup is linear in the lengths of `array` and `keys`. The input is not
 * mutated, and the result is a new array.
 *
 * @example
 * orderByKeys({
 *     array: [{ id: 2, name: "Bo" }, { id: 1, name: "Ann" }],
 *     keys: [1, 2, 3],
 *     key: "id",
 * })
 * // [{ id: 1, name: "Ann" }, { id: 2, name: "Bo" }, undefined]
 * @see {@link indexBy} Keeps one item for each key, as a record.
 * @see {@link groupBy} Keeps every item of a key as a list.
 * @see {@link joinByKey} Pairs items of two arrays that share a key.
 * @see {@link sortByOrder} Sorts by a list of keys and keeps every item.
 */
export function orderByKeys<Item, Key>({
    array,
    keys,
    key,
}: OrderByKeysArgumentsType<Item, Key>): (Item | undefined)[] {
    const read = resolveIteratee(key);
    const items = new Map<Key, Item>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        items.set(read(item, index, array), item);
    }

    return keys.map((wanted) => items.get(wanted));
}
