import type { GetCombinationsArgumentsType } from "./get-combinations.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    assertResultCount,
    maximumResultCount,
} from "../utils/result-limit.util.js";

/**
 * Returns every combination of `size` items, in lexicographic index order.
 *
 * Items are taken by increasing index, so duplicate values at different indexes
 * are kept. A `size` of `0` gives `[[]]`. A `size` above the length, or an
 * empty array with a positive `size`, gives `[]`. The whole result is built at
 * once. The input is not mutated, and each combination is a new array.
 *
 * @throws {@link RangeError} When `size` is not a non-negative integer.
 * @throws {@link RangeError} When the result would hold more than 1,000,000 combinations. It throws before building any.
 * @decision The limit counts the combinations, not the items they hold together.
 * @example
 * getCombinations({ array: [1, 2, 3], size: 2 }) // [[1, 2], [1, 3], [2, 3]]
 * getCombinations({ array: [1, 2, 3], size: 0 }) // [[]]
 * @see {@link getPermutations} Counts a different order as a different result.
 * @see {@link getPowerSet} Returns the combinations of every size.
 */
export function getCombinations<Item>({
    array,
    size,
}: GetCombinationsArgumentsType<Item>): Item[][] {
    assertNonNegativeInteger({
        functionName: "getCombinations",
        name: "size",
        value: size,
    });
    if (size > array.length) return [];

    assertResultCount({
        functionName: "getCombinations",
        count: countCombinations(array.length, size),
    });

    // Positions of the chosen items, advanced like an odometer.
    const indexes = Array.from({ length: size }, (_, position) => position);
    const combinations: Item[][] = [];
    for (;;) {
        combinations.push(indexes.map((index) => array[index] as Item));

        let position = size - 1;
        while (
            position >= 0 &&
            indexes[position] === array.length - size + position
        ) {
            position -= 1;
        }
        if (position < 0) return combinations;

        let nextIndex = (indexes[position] as number) + 1;
        for (; position < size; position += 1) {
            indexes[position] = nextIndex++;
        }
    }
}

/**
 * Each step is `C(length, chosen + 1)`, which only grows up to the smaller
 * side, so the loop stops as soon as the count passes the limit.
 */
function countCombinations(length: number, size: number): number {
    const smallerSide = Math.min(size, length - size);
    let count = 1;
    for (let chosen = 0; chosen < smallerSide; chosen += 1) {
        count = (count * (length - chosen)) / (chosen + 1);
        if (count > maximumResultCount) break;
    }

    return count;
}
