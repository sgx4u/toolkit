import type { FindDuplicateIndexesArgumentsType } from "./find-duplicate-indexes.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { groupEqualKeys, resolveComparison } from "../utils/comparison.util.js";

/**
 * Returns every index of each value that appears more than once.
 *
 * The first index of a repeated value is included, and the indexes are
 * ascending. An empty array, or an array without repeats, returns `[]`. With
 * the default equality items match under SameValueZero, and the work is linear.
 * A custom `equals` compares each item with the first item of every group found
 * so far. A bare array is the same as `{ array }`. The input is not mutated,
 * and the result is a new array.
 *
 * @decision When both `by` and `equals` are given, `by` wins and the keys are compared with SameValueZero.
 * @example
 * findDuplicateIndexes([1, 2, 1, 3, 2]) // [0, 1, 2, 4]
 * findDuplicateIndexes({ array: [1, 2, 1, 3, 2] }) // [0, 1, 2, 4]
 * @see {@link findDuplicateItems} Returns one item per repeated value, not the positions.
 */
export function findDuplicateIndexes<Item>(array: readonly Item[]): number[];
export function findDuplicateIndexes<Item>(
    findDuplicateIndexesArguments: FindDuplicateIndexesArgumentsType<Item>,
): number[];
export function findDuplicateIndexes<Item>(
    input: readonly Item[] | FindDuplicateIndexesArgumentsType<Item>,
): number[] {
    const { array, by, equals } =
        readArrayArguments<FindDuplicateIndexesArgumentsType<Item>>(input);
    const comparison = resolveComparison({ by, equals });
    const { groupOf, sizes } = groupEqualKeys({
        keys: comparison.keysOf(array),
        equals: comparison.equals,
    });

    const result: number[] = [];
    for (let index = 0; index < groupOf.length; index += 1) {
        if ((sizes[groupOf[index] as number] as number) > 1) {
            result.push(index);
        }
    }

    return result;
}
