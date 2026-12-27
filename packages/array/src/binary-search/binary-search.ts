import type { BinarySearchArgumentsType } from "./binary-search.type.js";
import {
    bisectSorted,
    createSortedSearch,
} from "../utils/sorted-search.util.js";

/**
 * Returns the lowest index of an item whose key ties with the key of `value` in
 * a sorted array, or `undefined` when there is none.
 *
 * Tying uses the same comparison as `sortBy`, so with `sensitivity: "base"`
 * `"b"` finds `"B"`. Among several tying items the lowest index is returned. An
 * empty array gives `undefined`. The array is not mutated.
 *
 * The array must be sorted with the same `by`, `direction`, `nulls`, `locale`,
 * `numeric` and `sensitivity`: use the options an array was given to `sortBy`
 * and the search finds the same order.
 *
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 language tag, even for an empty array.
 * @decision A function `by` gets index `0` and a one-item array, because a search sees items without their position.
 * @example
 * binarySearch({ array: [1, 2, 2, 3], value: 2 }) // 1
 * @see {@link getSortedInsertIndex} Gives the place for a value that is not in the array.
 */
export function binarySearch<Item>({
    array,
    value,
    ...options
}: BinarySearchArgumentsType<Item>): number | undefined {
    const search = createSortedSearch(options);
    const target = search.read(value);
    const index = bisectSorted({ array, search, target, isLast: false });
    const isFound =
        index < array.length &&
        search.compare(search.read(array[index] as Item), target) === 0;

    return isFound ? index : undefined;
}
