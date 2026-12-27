import type { MoveItemArgumentsType } from "./move-item.type.js";
import { resolveIndex } from "../utils/index.util.js";

/**
 * Moves the item at `from` so that it has the index `to` in the result.
 *
 * The item is taken out first and put back so that it sits at `to` in the
 * result. Negative indexes count from the end. The same `from` and `to` give a
 * copy. The result is always a new array and the input is not mutated.
 *
 * @throws {@link RangeError} When `from` or `to` is not an integer.
 * @decision An index outside the array does not throw: the result is an unchanged copy, as in `updateAt`, while an index that is not an integer throws.
 * @example
 * moveItem({ array: [1, 2, 3, 4], from: 0, to: 2 }) // [2, 3, 1, 4]
 * moveItem({ array: [1, 2, 3], from: -1, to: 0 }) // [3, 1, 2]
 * @see {@link swapItems} Exchanges two items and leaves the rest where they are.
 * @see {@link moveItems} Moves several items together.
 */
export function moveItem<Item>({
    array,
    from,
    to,
}: MoveItemArgumentsType<Item>): Item[] {
    const fromPosition = resolveIndex({
        functionName: "moveItem",
        name: "from",
        index: from,
        length: array.length,
    });
    const toPosition = resolveIndex({
        functionName: "moveItem",
        name: "to",
        index: to,
        length: array.length,
    });
    const result = [...array];
    if (fromPosition === undefined || toPosition === undefined) return result;

    result.splice(toPosition, 0, ...result.splice(fromPosition, 1));

    return result;
}
