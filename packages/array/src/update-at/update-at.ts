import type { UpdateAtArgumentsType } from "./update-at.type.js";
import { resolveIndex } from "../utils/index.util.js";

/**
 * Replaces the item at an index.
 *
 * `updater` is the next item, or a function `(item, index) => item` that is
 * called with the current item and its position in the array, after a negative
 * index has been resolved. A negative index counts from the end. The input is
 * not mutated, and the result is always a new array.
 *
 * @throws {@link RangeError} When `index` is not an integer.
 * @decision A function `updater` is always called, so a function value cannot be stored with `updateAt`.
 * @decision An index outside the array does not throw: the result is an unchanged copy and `updater` is not called, while an index that is not an integer throws.
 * @example
 * updateAt({ array: [1, 2, 3], index: 1, updater: 9 }) // [1, 9, 3]
 * updateAt({ array: [1, 2, 3], index: -1, updater: (item) => item * 10 }) // [1, 2, 30]
 * @see {@link updateWhere} Updates the items that match a predicate instead of one index.
 */
export function updateAt<Item>({
    array,
    index,
    updater,
}: UpdateAtArgumentsType<Item>): Item[] {
    const position = resolveIndex({
        functionName: "updateAt",
        name: "index",
        index,
        length: array.length,
    });
    const result = [...array];
    if (position === undefined) return result;

    result[position] =
        typeof updater === "function"
            ? (updater as (item: Item, index: number) => Item)(
                  array[position] as Item,
                  position,
              )
            : updater;

    return result;
}
