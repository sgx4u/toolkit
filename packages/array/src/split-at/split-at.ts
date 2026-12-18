import type { SplitAtArgumentsType } from "./split-at.type.js";

/**
 * Splits an array into the items before `index` and the items from `index` on.
 *
 * An `index` of `0`, or a negative one that reaches past the start, puts every
 * item on the right. An `index` equal to or past the length puts every item on
 * the left. An empty array gives two empty arrays. Both sides are new arrays,
 * and the input is not mutated.
 *
 * @decision `index` is passed to `slice` as it is: a negative index counts from the end, a fraction is truncated toward zero, and none throws.
 * @example
 * splitAt({ array: [1, 2, 3, 4], index: 1 }) // [[1], [2, 3, 4]]
 * splitAt({ array: [1, 2, 3, 4], index: -1 }) // [[1, 2, 3], [4]]
 * @see {@link splitWhen} Splits at the first item that matches a predicate instead of at an index.
 * @see {@link chunk} Splits into many fixed-size groups instead of two.
 */
export function splitAt<Item>({
    array,
    index,
}: SplitAtArgumentsType<Item>): [Item[], Item[]] {
    return [array.slice(0, index), array.slice(index)];
}
