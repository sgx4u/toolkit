import type {
    ArrayMultisetDiffType,
    DiffArraysArgumentsType,
} from "./diff-arrays.type.js";
import { pairItems } from "../utils/comparison.util.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Returns the items added to and removed from `first` to reach `second`.
 *
 * Items are matched as a multiset: each item of `first` is matched with the
 * earliest unmatched equal item of `second`, and one match uses up one item on
 * each side, so `[1]` against `[1, 1]` adds one `1`. `removed` holds the
 * unmatched items of `first` and `added` the unmatched items of `second`, both
 * in their original order. Equal arrays, in any order, give two empty lists,
 * and so do two empty arrays. With the default equality `NaN` matches `NaN` and
 * `-0` matches `0`, and the work is linear. A custom `equals` compares each
 * item of `first` with the unmatched items of `second`, so the work grows with
 * the product of the lengths. The inputs are not mutated, and both lists are
 * new arrays.
 *
 * @decision Each item of `first` is matched with the earliest unmatched equal item of `second`, so duplicates pair up in order.
 * @example
 * diffArrays({ first: [1, 1, 2], second: [1, 3] }) // { removed: [1, 2], added: [3] }
 * @see {@link isPermutationOf} Answers only whether the two sides match.
 * @see {@link diffArraysByKey} Matches items by a key and reports changed items.
 */
export function diffArrays<Item>({
    first,
    second,
    equals = sameValueZero,
}: DiffArraysArgumentsType<Item>): ArrayMultisetDiffType<Item> {
    const { firstPaired, secondPaired } = pairItems({ first, second, equals });

    return {
        added: second.filter((_, index) => !secondPaired[index]),
        removed: first.filter((_, index) => !firstPaired[index]),
    };
}
