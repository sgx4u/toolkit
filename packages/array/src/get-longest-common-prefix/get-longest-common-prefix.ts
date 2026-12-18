import type { GetLongestCommonPrefixArgumentsType } from "./get-longest-common-prefix.type.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Returns the leading items that two arrays share.
 *
 * Result items come from `first`. The result is empty when either array is
 * empty or the first items differ, and it is the whole shorter array when that
 * array leads the longer one. The result is a new array, and the inputs are not
 * mutated.
 *
 * @example
 * getLongestCommonPrefix({ first: [1, 2, 3], second: [1, 2, 9] }) // [1, 2]
 * @see {@link getLongestCommonSuffix} Compares from the end instead.
 * @see {@link getLongestCommonSubsequence} Allows gaps between the shared items.
 */
export function getLongestCommonPrefix<Item>({
    first,
    second,
    equals = sameValueZero,
}: GetLongestCommonPrefixArgumentsType<Item>): Item[] {
    const limit = Math.min(first.length, second.length);
    let length = 0;
    while (
        length < limit &&
        equals({ left: first[length]!, right: second[length]! })
    ) {
        length += 1;
    }

    return first.slice(0, length);
}
