import type { UpdateWhereArgumentsType } from "./update-where.type.js";

/**
 * Updates the first matching item, or every match.
 *
 * Without `all` the predicate stops being called at the first match. When
 * nothing matches, including for an empty array, the result is an unchanged
 * copy. The input is not mutated, and the result is always a new array.
 *
 * @decision The predicate sees the original array, so an earlier update is never visible to a later call, also when `all` is true.
 * @decision The updater is always a function, never a stored value, unlike the `replacement` of `replaceItem`.
 * @example
 * updateWhere({ array: [1, 2, 3, 4], predicate: (item) => item % 2 === 0, updater: (item) => item * 10 }) // [1, 20, 3, 4]
 * updateWhere({ array: [1, 2, 3, 4], predicate: (item) => item % 2 === 0, updater: (item) => item * 10, all: true }) // [1, 20, 3, 40]
 * @see {@link updateAt} Updates the item at one index.
 * @see {@link replaceItem} Swaps matching items for a fixed value.
 */
export function updateWhere<Item>({
    array,
    predicate,
    updater,
    all = false,
}: UpdateWhereArgumentsType<Item>): Item[] {
    const result = [...array];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        if (!predicate(item, index, array)) continue;

        result[index] = updater(item, index);
        if (!all) break;
    }

    return result;
}
