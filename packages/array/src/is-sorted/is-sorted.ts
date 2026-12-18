import type { IsSortedArgumentsType } from "./is-sorted.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import {
    compareSortKeyValues,
    prepareSortKeys,
    readItem,
    readSortKeyValues,
} from "../utils/sort.util.js";

/**
 * Reports whether `array` is already in the order `sortBy` would give it.
 *
 * Equal neighbours count as sorted, so the result is `true` for an array
 * `sortBy` returned with the same keys and options. An empty array and a
 * one-item array are sorted, and no key function is called for them. Each key
 * function is called once per item. The input is not mutated.
 *
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 language tag, even for an empty array, unless `keys` is an empty list.
 * @decision Keys of different kinds order by kind (numbers and bigints, dates, booleans, then text), as in `sortBy`, and a function key gets the item's real index.
 * @example
 * isSorted([1, 2, 2, 3]) // true
 * isSorted({ array: [3, 2, 1], direction: "descending" }) // true
 * @see {@link sortBy} Sorts a copy when the array is not sorted.
 */
export function isSorted<Item>(array: readonly Item[]): boolean;
export function isSorted<Item>(
    isSortedArguments: IsSortedArgumentsType<Item>,
): boolean;
export function isSorted<Item>(
    input: readonly Item[] | IsSortedArgumentsType<Item>,
): boolean {
    const {
        array,
        keys = [readItem],
        ...options
    } = readArrayArguments<IsSortedArgumentsType<Item>>(input);
    const prepared = prepareSortKeys(keys, options);

    if (array.length < 2) return true;

    let previous = readSortKeyValues(prepared, array[0] as Item, 0, array);
    for (let index = 1; index < array.length; index += 1) {
        const current = readSortKeyValues(
            prepared,
            array[index] as Item,
            index,
            array,
        );
        if (compareSortKeyValues(prepared, previous, current) > 0) return false;

        previous = current;
    }

    return true;
}
