import type { SortedSearchOptionsType } from "../types/sort.type.js";
import { prepareSortKeys, readItem } from "./sort.util.js";

/**
 * How a sorted search reads and orders keys: the one comparison `sortBy` uses
 * for a single key, so an array `sortBy` returned can be searched with the same
 * options.
 */
export type SortedSearchType<Item> = {
    /** Reads an item's key. A function `by` gets index `0` and `[item]`. */
    read: (item: Item) => unknown;
    /** Orders two key values, as `sortBy` does for one key. */
    compare: (left: unknown, right: unknown) => number;
};

/**
 * Builds the key reader and comparison for one search or merge.
 *
 * @throws {@link RangeError} When `locale` is not a valid language tag.
 */
export function createSortedSearch<Item>({
    by = readItem,
    ...options
}: SortedSearchOptionsType<Item>): SortedSearchType<Item> {
    const [key] = prepareSortKeys([by], options);
    const { read, compare } = key as NonNullable<typeof key>;

    return { read: (item) => read(item, 0, [item]), compare };
}

/**
 * Finds where `value` goes in a sorted array: before the items that tie with
 * it, or, when `isLast` is true, after them.
 *
 * @returns An index from `0` through the array length.
 */
export function findInsertIndex<Item>({
    array,
    value,
    isLast,
    ...options
}: SortedSearchOptionsType<Item> & {
    /** The sorted array to search. */
    array: readonly Item[];
    /** The item to place. */
    value: Item;
    /** Place after the items that tie instead of before them. */
    isLast: boolean;
}): number {
    const search = createSortedSearch(options);

    return bisectSorted({ array, search, target: search.read(value), isLast });
}

/**
 * Binary search for the first index whose key is not before `target`, or, when
 * `isLast` is true, whose key is after it. `target` is the key to place.
 */
export function bisectSorted<Item>({
    array,
    search,
    target,
    isLast,
}: {
    array: readonly Item[];
    search: SortedSearchType<Item>;
    target: unknown;
    isLast: boolean;
}): number {
    let low = 0;
    let high = array.length;
    while (low < high) {
        const middle = (low + high) >>> 1;
        const comparison = search.compare(
            search.read(array[middle] as Item),
            target,
        );
        if (isLast ? comparison <= 0 : comparison < 0) {
            low = middle + 1;
        } else {
            high = middle;
        }
    }

    return low;
}
