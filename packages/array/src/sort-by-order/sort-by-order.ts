import type { SortByOrderArgumentsType } from "./sort-by-order.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readItem } from "../utils/sort.util.js";

/**
 * Sorts a copy of `array` to follow a list of keys, such as
 * `["urgent", "high", "low"]`.
 *
 * Every item stays: items with the same key keep their input order, and items
 * whose key is not in `order` keep theirs after all the others, or before them
 * with `unlisted: "first"`. An empty `order` gives a copy. The result is a new
 * array and the input is not mutated.
 *
 * @example
 * sortByOrder({ array: ["S", "XL", "M", "S"], order: ["S", "M", "L"] }) // ["S", "S", "M", "XL"]
 * sortByOrder({
 *     array: [{ id: 1, level: "low" }, { id: 2, level: "urgent" }],
 *     order: ["urgent", "high", "low"],
 *     by: "level",
 * })
 * // [{ id: 2, level: "urgent" }, { id: 1, level: "low" }]
 * @see {@link orderByKeys} Returns one item for each key and drops the rest.
 * @see {@link sortBy} Sorts by the value of keys, not by a list.
 */
export function sortByOrder<Item>(
    sortByOrderArguments: Omit<SortByOrderArgumentsType<Item>, "by">,
): Item[];
export function sortByOrder<Item, Key>(
    sortByOrderArguments: SortByOrderArgumentsType<Item, Key>,
): Item[];
export function sortByOrder<Item, Key>({
    array,
    order,
    by = readItem as IterateeType<Item, Key>,
    unlisted = "last",
}: Omit<SortByOrderArgumentsType<Item, Key>, "by"> & {
    by?: IterateeType<Item, Key>;
}): Item[] {
    const readKey = resolveIteratee(by);
    const places = new Map<Key, number>();
    order.forEach((key, place) => {
        if (!places.has(key)) places.set(key, place);
    });
    const unlistedPlace = unlisted === "first" ? -1 : order.length;

    return array
        .map((item, index) => ({
            item,
            place: places.get(readKey(item, index, array)) ?? unlistedPlace,
        }))
        .sort((left, right) => left.place - right.place)
        .map(({ item }) => item);
}
