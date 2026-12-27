import type { IsPermutationOfArgumentsType } from "./is-permutation-of.type.js";
import { pairItems } from "../utils/comparison.util.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Reports whether two arrays hold the same items the same number of times.
 *
 * Order does not matter. `[1, 2, 2]` is a permutation of `[2, 1, 2]`, and not
 * of `[1, 2]` or of `[1, 1, 2]`. Arrays of different lengths give `false`, and
 * two empty arrays give `true`. `NaN` matches `NaN` by default, and `-0`
 * matches `0`. With the default equality the work is linear; a custom `equals`
 * compares each item of `first` with the items of `second` that no earlier item
 * took. The inputs are not mutated.
 *
 * @example
 * isPermutationOf({ first: [1, 2, 1], second: [1, 1, 2] }) // true
 * isPermutationOf({ first: [1, 2, 2], second: [1, 1, 2] }) // false
 * @see {@link diffArrays} Returns the items that have no match, instead of a yes or no.
 * @see {@link isEqualArray} Also requires the same order.
 */
export function isPermutationOf<Item>({
    first,
    second,
    equals = sameValueZero,
}: IsPermutationOfArgumentsType<Item>): boolean {
    if (first.length !== second.length) return false;

    const { firstPaired } = pairItems({
        first,
        second,
        equals,
    });

    return firstPaired.every(Boolean);
}
