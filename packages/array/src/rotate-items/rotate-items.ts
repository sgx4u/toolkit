import type { RotateItemsArgumentsType } from "./rotate-items.type.js";
import { assertInteger } from "../utils/number.util.js";

/**
 * Rotates the items of an array by `steps` and returns a new array.
 *
 * A positive `steps` moves items toward the end, so `1` turns `[1, 2, 3]` into
 * `[3, 1, 2]`. A negative `steps` moves them toward the start. The distance is
 * `steps` modulo the length, so any integer works, and a multiple of the length
 * returns a copy. An empty array gives `[]`. The input is not mutated.
 *
 * @throws {@link RangeError} When `steps` is not an integer.
 * @example
 * rotateItems({ array: [1, 2, 3], steps: 1 }) // [3, 1, 2]
 * rotateItems({ array: [1, 2, 3], steps: -1 }) // [2, 3, 1]
 * @see {@link splitAt} Cuts an array in two at an index instead of rotating it.
 */
export function rotateItems<Item>({
    array,
    steps,
}: RotateItemsArgumentsType<Item>): Item[] {
    assertInteger({ functionName: "rotateItems", name: "steps", value: steps });

    const split =
        array.length - (((steps % array.length) + array.length) % array.length);

    return [...array.slice(split), ...array.slice(0, split)];
}
