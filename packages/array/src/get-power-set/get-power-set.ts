import { getCombinations } from "../get-combinations/get-combinations.js";
import { readArray } from "../utils/argument-record.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns every subset, from the empty subset through the full array.
 *
 * Subsets are ordered by increasing size, and within a size by
 * lexicographic index order. A power set of `n` items has `2^n` subsets.
 * The whole result is built at once, so an array of more than 19 items,
 * which has more than 1,000,000 subsets, throws instead. A value that is not
 * an array returns `undefined`. The input is not mutated. Each subset is a
 * new array.
 *
 * @throws {@link RangeError} When the result would have more than 1,000,000 subsets.
 */
export function getPowerSet<Item>(array: readonly Item[]): Item[][];
export function getPowerSet(input: unknown): unknown[][] | undefined;
export function getPowerSet(input: unknown): unknown[][] | undefined {
    const array = readArray(input);
    if (array === undefined) return undefined;

    assertResultCount({
        functionName: "getPowerSet",
        name: "array",
        received: array,
        count: 2 ** array.length,
        results: "subsets",
    });

    const subsets: unknown[][] = [];
    for (let size = 0; size <= array.length; size += 1) {
        const combinations = getCombinations({ array, size }) as unknown[][];

        for (const combination of combinations) {
            subsets.push(combination);
        }
    }

    return subsets;
}
