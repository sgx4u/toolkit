import type { RemoveAtIndexesArgumentsType } from "./remove-at-indexes.type.js";
import { resolveIndex } from "../utils/index.util.js";

/**
 * Removes the items at the listed indexes.
 *
 * Negative indexes count from the end. The order of `indexes` does not matter,
 * and an index that is listed twice, or once as `0` and once as `-length`,
 * removes its item once. An empty `indexes` gives a copy. The result is always
 * a new array and the input is not mutated.
 *
 * @throws {@link RangeError} When an index is not an integer.
 * @decision An index outside the array is skipped and does not throw, as in `updateAt` and `moveItem`, while an index that is not an integer throws.
 * @example
 * removeAtIndexes({ array: [1, 2, 3, 4], indexes: [0, 2] }) // [2, 4]
 * removeAtIndexes({ array: [1, 2, 3, 4], indexes: [-1, 0] }) // [2, 3]
 * @see {@link removeItems} Removes by value or predicate instead of by index.
 */
export function removeAtIndexes<Item>({
    array,
    indexes,
}: RemoveAtIndexesArgumentsType<Item>): Item[] {
    const removed = new Set<number | undefined>(
        indexes.map((index) =>
            resolveIndex({
                functionName: "removeAtIndexes",
                name: "indexes",
                index,
                length: array.length,
            }),
        ),
    );

    return array.filter((_item, position) => !removed.has(position));
}
