import type { PadArrayEndArgumentsType } from "./pad-array-end.type.js";
import { assertInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Pads the end of an array with `value` up to `length` and returns a new array.
 *
 * An array that is already `length` long or longer is copied unchanged. Every
 * added slot holds the same `value` reference. The input is not mutated.
 *
 * @throws {@link RangeError} When `length` is not an integer, or would add more than 1,000,000 items. The error comes before anything is built.
 * @decision The limit counts the items added, not the length of the result, so padding a long array is allowed.
 * @example
 * padArrayEnd({ array: [1, 2], length: 4, value: 0 }) // [1, 2, 0, 0]
 * padArrayEnd({ array: [1, 2, 3], length: 2, value: 0 }) // [1, 2, 3]
 * @see {@link padArrayStart} Pads the start instead.
 */
export function padArrayEnd<Item>({
    array,
    length,
    value,
}: PadArrayEndArgumentsType<Item>): Item[] {
    assertInteger({
        functionName: "padArrayEnd",
        name: "length",
        value: length,
    });
    const count = Math.max(0, length - array.length);
    assertResultCount({ functionName: "padArrayEnd", count });

    return array.concat(new Array<Item>(count).fill(value));
}
