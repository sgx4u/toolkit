import type { GetSortedInsertIndexArgumentsType } from "./get-sorted-insert-index.type.js";
import { findInsertIndex } from "../utils/sorted-search.util.js";

/**
 * Returns the lowest index at which `value` can be inserted into a sorted array
 * and keep it sorted.
 *
 * The index is before every item whose key ties with the key of `value`. The
 * array must be sorted with the same `by`, `direction`, `nulls`, `locale`,
 * `numeric` and `sensitivity`; the search takes the options `sortBy` takes, so
 * the options an array was given to `sortBy` find the same order. An empty
 * array gives `0`. The array is not mutated.
 *
 * @returns An index from `0` for a value that sorts first, up to the array
 * length for one that sorts last.
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 language tag,
 * even for an empty array.
 * @decision A function `by` gets index `0` and a one-item array, because a search reads keys without the items' positions.
 * @example
 * getSortedInsertIndex({ array: [1, 2, 2, 4], value: 2 }) // 1
 * @see {@link getSortedLastInsertIndex} Gives the index after equal items.
 * @see {@link insertSorted} Returns the array with the value inserted.
 */
export function getSortedInsertIndex<Item>({
    array,
    value,
    ...options
}: GetSortedInsertIndexArgumentsType<Item>): number {
    return findInsertIndex({ ...options, array, value, isLast: false });
}
