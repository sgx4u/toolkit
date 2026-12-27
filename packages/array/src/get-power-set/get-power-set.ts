import { getCombinations } from "../get-combinations/get-combinations.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns every subset, from the empty subset through the full array.
 *
 * An array of `n` items has `2^n` subsets, so an empty array gives `[[]]`.
 * Subsets are ordered by increasing size, and within a size by lexicographic
 * index order. Duplicate values at different indexes are kept. The input is not
 * mutated, and each subset is a new array.
 *
 * @throws {@link RangeError} When the result would hold more than 1,000,000
 * subsets, which is any array of more than 19 items. It throws before
 * building any.
 * @example
 * getPowerSet([1, 2]) // [[], [1], [2], [1, 2]]
 * @see {@link getCombinations} Returns only the subsets of one size.
 */
export function getPowerSet<Item>(array: readonly Item[]): Item[][] {
    assertResultCount({
        functionName: "getPowerSet",
        count: 2 ** array.length,
    });

    const subsets: Item[][] = [];
    for (let size = 0; size <= array.length; size += 1) {
        for (const combination of getCombinations({ array, size })) {
            subsets.push(combination);
        }
    }

    return subsets;
}
