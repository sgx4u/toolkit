import type { PadArrayStartArgumentsType } from "./pad-array-start.type.js";
import { assertInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Pads the start of an array with `value` up to `length` and returns a new
 * array.
 *
 * An array that is already `length` long or longer is copied unchanged. Every
 * added slot holds the same `value` reference. The input is not mutated.
 *
 * @throws {@link RangeError} When `length` is not an integer, or would add more than 1,000,000 items. The error comes before anything is built.
 * @decision The limit counts the items added, not the length of the result, so padding a long array is allowed.
 * @example
 * padArrayStart({ array: [1, 2], length: 4, value: 0 }) // [0, 0, 1, 2]
 * padArrayStart({ array: [1, 2, 3], length: 2, value: 0 }) // [1, 2, 3]
 * @see {@link padArrayEnd} Pads the end instead.
 */
export function padArrayStart<Item>({
    array,
    length,
    value,
}: PadArrayStartArgumentsType<Item>): Item[] {
    assertInteger({
        functionName: "padArrayStart",
        name: "length",
        value: length,
    });
    const count = Math.max(0, length - array.length);
    assertResultCount({ functionName: "padArrayStart", count });

    return new Array<Item>(count).fill(value).concat(array);
}
