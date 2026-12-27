import type { SplitWhenArgumentsType } from "./split-when.type.js";

/**
 * Splits an array at the first item that satisfies `predicate`.
 *
 * That item is the first of the right side. `predicate` is called with the
 * item, its index and the array, is not called after the first match, and a
 * truthy result counts. When the first item matches, the left side is empty.
 * When no item matches, the right side is empty. An empty array gives two empty
 * arrays. Both sides are new arrays, and the input is not mutated.
 *
 * @example
 * splitWhen({ array: [1, 2, 3, 4], predicate: (item) => item > 2 }) // [[1, 2], [3, 4]]
 * @see {@link splitAt} Splits at an index instead of at a match.
 * @see {@link partition} Sorts every item into two arrays instead of splitting once.
 * @see {@link chunkWhen} Splits at every place where two neighbours meet a condition.
 */
export function splitWhen<Item>({
    array,
    predicate,
}: SplitWhenArgumentsType<Item>): [Item[], Item[]] {
    let splitIndex = 0;
    while (
        splitIndex < array.length &&
        !predicate(array[splitIndex] as Item, splitIndex, array)
    ) {
        splitIndex += 1;
    }

    return [array.slice(0, splitIndex), array.slice(splitIndex)];
}
