import type { MergeSortedArgumentsType } from "./merge-sorted.type.js";
import { createSortedSearch } from "../utils/sorted-search.util.js";

/**
 * Merges two sorted arrays into one sorted array.
 *
 * On a tie the item of `first` comes first, so the merge is stable. Both arrays
 * must be sorted with the same `by`, `direction`, `nulls`, `locale`, `numeric`
 * and `sensitivity`; the options are the ones `sortBy` takes. A function `by`
 * is called once per item, with the item, index `0` and a one-element array. An
 * empty array on either side gives a copy of the other. The inputs are not
 * mutated and the result is a new array.
 *
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 language tag, even for empty arrays.
 * @decision Keys of different kinds order by kind (numbers and bigints, dates, booleans, then text), as `sortBy` orders them, so a mixed array never forms a cycle.
 * @example
 * mergeSorted({ first: [1, 3], second: [2, 4] }) // [1, 2, 3, 4]
 * @see {@link sortBy} Sorts an unsorted array.
 * @see {@link insertSorted} Adds one item to a sorted array.
 */
export function mergeSorted<Item>({
    first,
    second,
    ...options
}: MergeSortedArgumentsType<Item>): Item[] {
    const { read, compare } = createSortedSearch(options);
    const firstKeys = first.map(read);
    const secondKeys = second.map(read);
    const result: Item[] = [];
    let firstIndex = 0;
    let secondIndex = 0;

    while (firstIndex < first.length && secondIndex < second.length) {
        if (compare(firstKeys[firstIndex], secondKeys[secondIndex]) <= 0) {
            result.push(first[firstIndex] as Item);
            firstIndex += 1;
        } else {
            result.push(second[secondIndex] as Item);
            secondIndex += 1;
        }
    }

    return result.concat(first.slice(firstIndex), second.slice(secondIndex));
}
