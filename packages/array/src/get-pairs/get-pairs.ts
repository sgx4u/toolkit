import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns every unordered pair of items, in lexicographic index order.
 *
 * An array of `n` items has `n * (n - 1) / 2` pairs, and fewer than two items
 * gives `[]`. Pairs are taken by increasing index, so duplicate values at
 * different indexes are kept. The input is not mutated, and each pair is a new
 * tuple.
 *
 * @throws {@link RangeError} When the result would hold more than 1,000,000
 * pairs (an array of more than 1,414 items). It throws before building any.
 * @example
 * getPairs([1, 2, 3]) // [[1, 2], [1, 3], [2, 3]]
 * @see {@link getCombinations} Chooses groups of any size, not only two.
 */
export function getPairs<Item>(array: readonly Item[]): [Item, Item][] {
    assertResultCount({
        functionName: "getPairs",
        count: (array.length * (array.length - 1)) / 2,
    });

    const pairs: [Item, Item][] = [];
    for (let first = 0; first < array.length; first += 1) {
        for (let second = first + 1; second < array.length; second += 1) {
            pairs.push([array[first] as Item, array[second] as Item]);
        }
    }

    return pairs;
}
