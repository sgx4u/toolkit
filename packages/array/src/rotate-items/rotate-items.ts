import type { RotateItemsArgumentsType } from "./rotate-items.type.js";
import { copyArray, copyRange, readItem } from "../utils/array.util.js";
import { assertInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Rotates items by `count` and returns a new array.
 *
 * A positive count moves items toward the end: `[1, 2, 3]` and `1` becomes
 * `[3, 1, 2]`. A negative count moves items toward the start: `-1` becomes
 * `[2, 3, 1]`. The distance is `count` modulo the length. An empty array
 * returns `[]` for any finite integer count. A normalized distance of `0`
 * returns a shallow copy. A present `count` is checked before the source
 * array is read.
 *
 * @returns The rotated array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `count` is missing or is not a number, even when `array` is not an array.
 * @throws {@link RangeError} When `count` is not a finite integer.
 */
export function rotateItems<Item>(
    rotateItemsArguments: RotateItemsArgumentsType<Item>,
): Item[] | undefined {
    const resolved =
        readArgumentRecord<RotateItemsArgumentsType<Item>>(
            rotateItemsArguments,
        );
    if (resolved === undefined) return undefined;

    const count = assertInteger({
        functionName: "rotateItems",
        name: "count",
        value: resolved.count,
    });
    const array = readArray<Item>(resolved.array);
    if (array === undefined) return undefined;

    return rotateBy({ array, count });
}

/**
 * Moves the last `normalized` items to the front.
 *
 * @param count - A finite integer distance. Negatives are allowed.
 */
function rotateBy<Item>({
    array,
    count,
}: {
    array: readonly Item[];
    count: number;
}): Item[] {
    if (array.length === 0) return [];

    const normalized = ((count % array.length) + array.length) % array.length;
    if (normalized === 0) return copyArray(array);

    const split = array.length - normalized;
    const rotated = copyRange({ array, start: split, end: array.length });
    for (let index = 0; index < split; index += 1) {
        rotated.push(readItem({ array, index }));
    }

    return rotated;
}
