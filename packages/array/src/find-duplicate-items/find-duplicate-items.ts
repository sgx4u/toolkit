import type { FindDuplicateItemsArgumentsType } from "./find-duplicate-items.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { groupEqualKeys, resolveComparison } from "../utils/comparison.util.js";

/**
 * Returns the first occurrence of each value that appears more than once.
 *
 * The result keeps the order of those first occurrences, and a value is
 * reported once however often it repeats. The returned item is the first one
 * with the key. An empty array, or an array without repeats, returns `[]`. With
 * the default equality items match under SameValueZero, and the work is linear.
 * A custom `equals` compares each item with the first item of every group found
 * so far. A bare array is the same as `{ array }`. The input is not mutated,
 * and the result is a new array.
 *
 * @decision When both `by` and `equals` are given, `by` wins and the keys are compared with SameValueZero.
 * @example
 * findDuplicateItems([1, 2, 1, 3, 2]) // [1, 2]
 * findDuplicateItems({ array: [1, 2, 1, 3, 2] }) // [1, 2]
 * @see {@link findDuplicateIndexes} Returns the positions of the repeats, not the items.
 * @see {@link getUniqueItems} Removes the repeats instead of reporting them.
 */
export function findDuplicateItems<Item>(array: readonly Item[]): Item[];
export function findDuplicateItems<Item>(
    findDuplicateItemsArguments: FindDuplicateItemsArgumentsType<Item>,
): Item[];
export function findDuplicateItems<Item>(
    input: readonly Item[] | FindDuplicateItemsArgumentsType<Item>,
): Item[] {
    const { array, by, equals } =
        readArrayArguments<FindDuplicateItemsArgumentsType<Item>>(input);
    const comparison = resolveComparison({ by, equals });
    const { firstPositions, sizes } = groupEqualKeys({
        keys: comparison.keysOf(array),
        equals: comparison.equals,
    });

    return firstPositions
        .filter((_, group) => (sizes[group] as number) > 1)
        .map((position) => array[position] as Item);
}
