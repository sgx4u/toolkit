import type { GetLongestCommonSubsequenceArgumentsType } from "./get-longest-common-subsequence.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import { findCommonIndexes } from "../utils/sequence.util.js";

/**
 * Returns one longest common subsequence of two arrays.
 *
 * Result items come from `first`, in order: the longest list of items that
 * appear in both arrays in the same order, with gaps allowed. The result is
 * empty when nothing is shared or either array is empty. When several
 * subsequences have the same length, the same inputs always give the same one.
 *
 * Time grows with the input length times the number of differences, and extra
 * memory with the input length. Long arrays that differ little are fast, and an
 * array and its reverse are the slowest case. Under the default equality, items
 * that are missing from the other array are set aside first, so unrelated
 * arrays are fast too. A custom `equals` cannot be hashed and runs on the whole
 * arrays. No table of `first.length * second.length` cells is built. The result
 * is a new array, and the inputs are not mutated.
 *
 * @example
 * getLongestCommonSubsequence({ first: [1, 2, 3, 4], second: [2, 4, 6] }) // [2, 4]
 * @see {@link getLongestCommonPrefix} Shares only the leading items.
 * @see {@link getLongestCommonSuffix} Shares only the trailing items.
 * @see {@link diffArraySequence} Turns the same match into a patch.
 */
export function getLongestCommonSubsequence<Item>({
    first,
    second,
    equals = sameValueZero,
}: GetLongestCommonSubsequenceArgumentsType<Item>): Item[] {
    const { firstIndexes } = findCommonIndexes({ first, second, equals });

    return firstIndexes.map((index) => first[index]!);
}
