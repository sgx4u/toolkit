import type { CreateComparatorArgumentsType } from "./create-comparator.type.js";
import {
    compareSortKeyValues,
    prepareSortKeys,
    readSortKeyValues,
} from "../utils/sort.util.js";

/**
 * Builds a comparator for `Array.prototype.sort` from the same keys and options
 * `sortBy` takes.
 *
 * The comparator returns a negative number, `0` or a positive number, and `0`
 * means every key tied. It orders items as `sortBy` does with the same keys and
 * options, for keys that do not read the index or the array. An item that is
 * itself `undefined` always goes last, whatever `nulls` says, because
 * `Array.prototype.sort` never passes one to a comparator. An empty `keys` list
 * ties every pair.
 *
 * The collators are built once, when `createComparator` runs, so an invalid
 * `locale` throws then and not when the comparator is called.
 *
 * @throws {@link RangeError} When at least one key is given and `locale` is not a valid BCP 47 language tag.
 * @decision A key function gets the item, index `0` and a one-item array holding that item, because a comparator sees items without their position; a key that reads its index or array differs from `sortBy`.
 * @decision Keys of different kinds order by kind: numbers and bigints, dates, booleans, then text.
 * @example
 * [{ id: 2 }, { id: 1 }].sort(createComparator({ keys: ["id"] })) // [{ id: 1 }, { id: 2 }]
 * @see {@link sortBy} Sorts a copy of an array directly.
 */
export function createComparator<Item>({
    keys,
    ...options
}: CreateComparatorArgumentsType<Item>): (left: Item, right: Item) => number {
    const prepared = prepareSortKeys(keys, options);

    return (left, right) =>
        compareSortKeyValues(
            prepared,
            readSortKeyValues(prepared, left, 0, [left]),
            readSortKeyValues(prepared, right, 0, [right]),
        );
}
