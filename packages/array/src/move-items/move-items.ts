import type { MoveItemsArgumentsType } from "./move-items.type.js";
import { resolveIndex } from "../utils/index.util.js";

/**
 * Moves the items at `indexes` together, so that the first of them has the
 * index `to` in the result.
 *
 * The moved items become one block and keep their order in the array, whatever
 * the order of `indexes`. Use it when a user drags several selected rows or
 * cards at once. With one index it gives what `moveItem` gives. The result is
 * always a new array and the input is not mutated. A `to` outside the array
 * gives an unchanged copy, as in `moveItem`.
 *
 * @throws {@link RangeError} When `to` or one of `indexes` is not an integer.
 * @example
 * moveItems({ array: ["a", "b", "c", "d", "e"], indexes: [0, 3], to: 1 }) // ["b", "a", "d", "c", "e"]
 * moveItems({ array: ["a", "b", "c", "d"], indexes: [0, 1], to: -1 }) // ["c", "d", "a", "b"]
 * @see {@link moveItem} Moves one item.
 */
export function moveItems<Item>({
    array,
    indexes,
    to,
}: MoveItemsArgumentsType<Item>): Item[] {
    const toPosition = resolveIndex({
        functionName: "moveItems",
        name: "to",
        index: to,
        length: array.length,
    });
    const positions = new Set(
        indexes.map((index) =>
            resolveIndex({
                functionName: "moveItems",
                name: "indexes",
                index,
                length: array.length,
            }),
        ),
    );
    if (toPosition === undefined) return [...array];

    const moved = array.filter((_, index) => positions.has(index));
    const kept = array.filter((_, index) => !positions.has(index));

    return [...kept.slice(0, toPosition), ...moved, ...kept.slice(toPosition)];
}
