import type { ReplaceItemArgumentsType } from "./replace-item.type.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Replaces the first item equal to `item`, or every equal item.
 *
 * Equality is SameValueZero unless `equals` is given, so `NaN` equals `NaN`.
 * When nothing matches, including for an empty array, the result is an
 * unchanged copy. Without `all` the comparison stops at the first match. The
 * result is always a new array and the input is not mutated.
 *
 * @example
 * replaceItem({ array: [1, 2, 1], item: 1, replacement: 9 }) // [9, 2, 1]
 * replaceItem({ array: [1, 2, 1], item: 1, replacement: 9, all: true }) // [9, 2, 9]
 * @see {@link updateWhere} Computes each replacement from the matching item.
 * @see {@link toggleItem} Removes an equal item, or adds it when it is missing.
 */
export function replaceItem<Item>({
    array,
    item,
    replacement,
    equals = sameValueZero,
    all = false,
}: ReplaceItemArgumentsType<Item>): Item[] {
    const result = [...array];
    for (let index = 0; index < array.length; index += 1) {
        if (!equals({ left: array[index] as Item, right: item })) continue;

        result[index] = replacement;
        if (!all) break;
    }

    return result;
}
