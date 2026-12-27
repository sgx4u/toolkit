import type { GetLongestCommonSuffixArgumentsType } from "./get-longest-common-suffix.type.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Returns the trailing items that two arrays share.
 *
 * Result items come from `first`, in their original order. The result is empty
 * when either array is empty or the last items differ, and it is the whole
 * shorter array when that array ends the longer one. The result is a new array,
 * and the inputs are not mutated.
 *
 * @example
 * getLongestCommonSuffix({ first: [1, 2, 3], second: [9, 2, 3] }) // [2, 3]
 * @see {@link getLongestCommonPrefix} Compares from the start instead.
 * @see {@link getLongestCommonSubsequence} Allows gaps between the shared items.
 */
export function getLongestCommonSuffix<Item>({
    first,
    second,
    equals = sameValueZero,
}: GetLongestCommonSuffixArgumentsType<Item>): Item[] {
    const limit = Math.min(first.length, second.length);
    let length = 0;
    while (
        length < limit &&
        equals({
            left: first[first.length - 1 - length]!,
            right: second[second.length - 1 - length]!,
        })
    ) {
        length += 1;
    }

    return first.slice(first.length - length);
}
