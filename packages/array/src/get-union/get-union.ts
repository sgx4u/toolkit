import type { GetUnionArgumentsType } from "./get-union.type.js";
import { readArraysArguments } from "../utils/arguments.util.js";
import { resolveComparison } from "../utils/comparison.util.js";
import { createMembership } from "../utils/equality.util.js";

/**
 * Keeps the first-seen item from every array.
 *
 * A value that appears in a later array is dropped when an earlier array
 * already had it, and duplicates inside one array are dropped. The stored value
 * is the first item that had the key. An empty list, or only empty arrays,
 * returns `[]`. A bare list of arrays is the same as `{ arrays }`. Arrays of
 * different item types give a result typed as the union of those types. With
 * the default equality the work is linear. A custom `equals` compares each item
 * with the items kept so far. The inputs are not mutated, and the result is a
 * new array.
 *
 * @decision When both `by` and `equals` are given, `by` wins and its keys are compared with SameValueZero.
 * @example
 * getUnion([[1, 2], [2, 3]]) // [1, 2, 3]
 * getUnion({ arrays: [[1, 2], [2, 3]] }) // [1, 2, 3]
 * @see {@link getIntersection} Keeps only the items every array has.
 * @see {@link getSymmetricDifference} Keeps the items found in an odd number of arrays.
 */
export function getUnion<Arrays extends readonly (readonly unknown[])[]>(
    arrays: Arrays,
): Arrays[number][number][];
export function getUnion<Arrays extends readonly (readonly unknown[])[]>(
    getUnionArguments: GetUnionArgumentsType<Arrays[number][number]> & {
        arrays: Arrays;
    },
): Arrays[number][number][];
export function getUnion(
    input: readonly (readonly unknown[])[] | GetUnionArgumentsType<unknown>,
): unknown[] {
    const { arrays, by, equals } =
        readArraysArguments<GetUnionArgumentsType<unknown>>(input);
    const comparison = resolveComparison({ by, equals });
    const seen = createMembership(comparison.equals);
    const result: unknown[] = [];

    for (const array of arrays) {
        const keys = comparison.keysOf(array);
        for (let index = 0; index < array.length; index += 1) {
            const key = keys[index];
            if (seen.has(key)) continue;

            seen.add(key);
            result.push(array[index]);
        }
    }

    return result;
}
