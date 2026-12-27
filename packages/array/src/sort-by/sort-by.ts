import type { SortByArgumentsType } from "./sort-by.type.js";
import {
    compareSortKeyValues,
    prepareSortKeys,
    readSortKeyValues,
} from "../utils/sort.util.js";

/**
 * Sorts a copy of `array` by one or more keys.
 *
 * The sort is stable: items whose keys all tie keep their input order, also in
 * descending order. Each key function is called once per item, with the item,
 * its index and the array. Numbers and bigints compare by value, dates by time,
 * booleans with `false` before `true`, and every other key as text through
 * `Intl.Collator`. `null`, `undefined`, `NaN` and invalid-date keys tie with
 * each other and go where `nulls` says, and descending order does not move
 * them. An empty array gives `[]`, and an empty `keys` list gives a shallow
 * copy. The result is a new array and the input is not mutated. `numeric` and
 * `sensitivity` take precedence over `-u-kn` and `-u-ks` extensions in
 * `locale`.
 *
 * @throws {@link RangeError} When at least one key is given and `locale` is not a valid BCP 47 language tag, even for an empty array.
 * @decision A function key gets the item's real index and the array, where `createComparator` and the sorted searches pass index `0`, because they see items without their position.
 * @decision Keys of different kinds order by kind (numbers and bigints, dates, booleans, then text), so a mixed array never forms a cycle.
 * @example
 * sortBy({ array: [{ id: 2 }, { id: 1 }], keys: ["id"] }) // [{ id: 1 }, { id: 2 }]
 * sortBy({ array: [{ name: "Cy", age: 30 }, { name: "Ann", age: 25 }, { name: "Bo", age: 30 }], keys: ["age", "name"] }) // Ann, Bo, Cy
 * @see {@link createComparator} Builds a comparator from the same keys for `Array.prototype.sort`.
 * @see {@link getRanks} Returns the rank of each item with the same compare options.
 * @see {@link sortNatural} Sorts by one key with numeric text order.
 * @see {@link getTopItems} Returns only the first items of this order.
 * @see {@link sortTopologically} Orders items by the keys they depend on.
 * @see {@link getOrderKeyBetween} Makes a key that sorts between two others.
 * @see {@link sortByOrder} Sorts by a list of keys, such as a priority order.
 */
export function sortBy<Item>({
    array,
    keys,
    ...options
}: SortByArgumentsType<Item>): Item[] {
    const prepared = prepareSortKeys(keys, options);
    const values = array.map((item, index) =>
        readSortKeyValues(prepared, item, index, array),
    );

    return array
        .map((_item, index) => index)
        .sort((left, right) =>
            compareSortKeyValues(
                prepared,
                values[left] as unknown[],
                values[right] as unknown[],
            ),
        )
        .map((index) => array[index] as Item);
}
