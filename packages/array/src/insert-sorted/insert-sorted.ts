import type { InsertSortedArgumentsType } from "./insert-sorted.type.js";
import { findInsertIndex } from "../utils/sorted-search.util.js";

/**
 * Returns a copy of a sorted array with `value` inserted in its place.
 *
 * `value` goes before the items whose key ties with its own. The array must be
 * sorted with the same `by`, `direction`, `nulls`, `locale`, `numeric` and
 * `sensitivity`; the options are the ones `sortBy` takes. The input is not
 * mutated. An empty array gives a one-item array.
 *
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 language tag,
 * even for an empty array.
 * @decision A function `by` gets index `0` and a one-item array, because a search reads keys without the items' positions.
 * @example
 * insertSorted({ array: [1, 3, 5], value: 4 }) // [1, 3, 4, 5]
 * @see {@link getSortedInsertIndex} Returns the index without copying.
 * @see {@link mergeSorted} Joins two sorted arrays.
 */
export function insertSorted<Item>({
    array,
    value,
    ...options
}: InsertSortedArgumentsType<Item>): Item[] {
    const index = findInsertIndex({ ...options, array, value, isLast: false });

    return [...array.slice(0, index), value, ...array.slice(index)];
}
