import type { SwapItemsArgumentsType } from "./swap-items.type.js";
import { resolveIndex } from "../utils/index.util.js";

/**
 * Swaps the items at two indexes.
 *
 * Negative indexes count from the end. The same index twice gives a copy. The
 * input is not mutated, and the result is always a new array.
 *
 * @throws {@link RangeError} When `firstIndex` or `secondIndex` is not an integer.
 * @decision An index outside the array does not throw: the result is an unchanged copy, as in `moveItem`, while an index that is not an integer throws.
 * @example
 * swapItems({ array: [1, 2, 3], firstIndex: 0, secondIndex: 2 }) // [3, 2, 1]
 * swapItems({ array: [1, 2, 3], firstIndex: -2, secondIndex: -1 }) // [1, 3, 2]
 * @see {@link moveItem} Moves one item and shifts the ones between.
 */
export function swapItems<Item>({
    array,
    firstIndex,
    secondIndex,
}: SwapItemsArgumentsType<Item>): Item[] {
    const firstPosition = resolveIndex({
        functionName: "swapItems",
        name: "firstIndex",
        index: firstIndex,
        length: array.length,
    });
    const secondPosition = resolveIndex({
        functionName: "swapItems",
        name: "secondIndex",
        index: secondIndex,
        length: array.length,
    });
    const result = [...array];
    if (firstPosition === undefined || secondPosition === undefined) {
        return result;
    }

    result[firstPosition] = array[secondPosition] as Item;
    result[secondPosition] = array[firstPosition] as Item;

    return result;
}
