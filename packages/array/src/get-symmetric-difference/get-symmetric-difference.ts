import type { GetSymmetricDifferenceArgumentsType } from "./get-symmetric-difference.type.js";
import { readArraysArguments } from "../utils/arguments.util.js";
import { groupEqualKeys, resolveComparison } from "../utils/comparison.util.js";

/**
 * Keeps the items that occur in an odd number of the arrays.
 *
 * Each array counts once, so repeats inside one array do not change the result.
 * Three copies of `[1]` give `[1]` because three is odd, and two copies give
 * `[]`. For two arrays this is the usual symmetric difference. The result keeps
 * the first-seen order across the arrays, and the stored value is the first
 * item that had the key. One array returns its unique items, and an empty list
 * returns `[]`. A bare list of arrays is the same as `{ arrays }`. Arrays of
 * different item types give a result typed as the union of those types. With
 * the default equality the work is linear. A custom `equals` compares each item
 * with the items seen so far. When both `by` and `equals` are given, `by` wins.
 * The inputs are not mutated, and the result is a new array.
 *
 * @example
 * getSymmetricDifference([[1, 2], [2, 3]]) // [1, 3]
 * getSymmetricDifference({ arrays: [[1, 2, 2], [2, 3]] }) // [1, 3]
 * @see {@link getDifference} Keeps what one array has and the others lack.
 * @see {@link getUnion} Keeps every item of every array.
 */
export function getSymmetricDifference<
    Arrays extends readonly (readonly unknown[])[],
>(arrays: Arrays): Arrays[number][number][];
export function getSymmetricDifference<
    Arrays extends readonly (readonly unknown[])[],
>(
    getSymmetricDifferenceArguments: GetSymmetricDifferenceArgumentsType<
        Arrays[number][number]
    > & { arrays: Arrays },
): Arrays[number][number][];
export function getSymmetricDifference(
    input:
        | readonly (readonly unknown[])[]
        | GetSymmetricDifferenceArgumentsType<unknown>,
): unknown[] {
    const { arrays, by, equals } =
        readArraysArguments<GetSymmetricDifferenceArgumentsType<unknown>>(
            input,
        );
    const comparison = resolveComparison({ by, equals });

    // One entry per array and key, so each array counts once.
    const items: unknown[] = [];
    const keys: unknown[] = [];
    for (const array of arrays) {
        const arrayKeys = comparison.keysOf(array);
        const { firstPositions } = groupEqualKeys({
            keys: arrayKeys,
            equals: comparison.equals,
        });
        for (const position of firstPositions) {
            items.push(array[position]);
            keys.push(arrayKeys[position]);
        }
    }

    const { firstPositions, sizes } = groupEqualKeys({
        keys,
        equals: comparison.equals,
    });

    return firstPositions
        .filter((_, group) => (sizes[group] as number) % 2 === 1)
        .map((position) => items[position]);
}
