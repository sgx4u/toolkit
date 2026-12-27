import type { GetDifferenceArgumentsType } from "./get-difference.type.js";
import { resolveComparison } from "../utils/comparison.util.js";
import { createMembership } from "../utils/equality.util.js";

/**
 * Keeps the unique items of `array` that appear in none of `others`.
 *
 * The result keeps the first-seen order of `array` and drops repeats. An empty
 * `others` list, or only empty arrays in it, returns the unique items of
 * `array`. An empty `array` returns `[]`. With the default equality items match
 * under SameValueZero, and the work is linear. A custom `equals` compares each
 * item with the items of `others`. The inputs are not mutated, and the result
 * is a new array.
 *
 * @decision When both `by` and `equals` are given, `by` wins and the keys are compared with SameValueZero.
 * @example
 * getDifference({ array: [1, 2, 2, 3], others: [[2], [4]] }) // [1, 3]
 * @see {@link removeItems} With `values` removes the matches but keeps the repeats.
 * @see {@link getSymmetricDifference} Keeps what is in only one of several arrays.
 */
export function getDifference<Item>({
    array,
    others,
    by,
    equals,
}: GetDifferenceArgumentsType<Item>): Item[] {
    const comparison = resolveComparison({ by, equals });
    const excluded = createMembership(comparison.equals, true);
    for (const other of others) {
        for (const key of comparison.keysOf(other)) {
            excluded.add(key);
        }
    }

    const keys = comparison.keysOf(array);
    const seen = createMembership(comparison.equals);
    const result: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const key = keys[index];
        if (excluded.has(key) || seen.has(key)) continue;

        seen.add(key);
        result.push(array[index] as Item);
    }

    return result;
}
