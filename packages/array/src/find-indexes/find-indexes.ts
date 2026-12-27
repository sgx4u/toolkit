import type { FindIndexesArgumentsType } from "./find-indexes.type.js";

/**
 * Returns every index whose item satisfies `predicate`, in ascending order.
 *
 * Every item is visited once. An empty array, or an array where nothing
 * matches, gives a new `[]`. The array is not mutated.
 *
 * @throws Whatever `predicate` throws. The function throws nothing else.
 * @example
 * findIndexes({ array: [1, 2, 1], predicate: (item) => item === 1 }) // [0, 2]
 * findIndexes({ array: [], predicate: () => true }) // []
 * @see {@link countOccurrences} Counts equal items instead of listing matching indexes.
 */
export function findIndexes<Item>({
    array,
    predicate,
}: FindIndexesArgumentsType<Item>): number[] {
    const indexes: number[] = [];
    for (let index = 0; index < array.length; index += 1) {
        if (predicate(array[index] as Item, index, array)) indexes.push(index);
    }

    return indexes;
}
