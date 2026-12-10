import type { PadArrayEndArgumentsType } from "./pad-array-end.type.js";
import { copyArray } from "../utils/array.util.js";
import { rangeError } from "../utils/errors.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/** The longest array the language allows, `2^32 - 1`. */
const maximumArrayLength = 4_294_967_295;

/**
 * Pads the end of a copy until it reaches `length`.
 *
 * A source that is already at least `length` returns a shallow copy.
 * A present `length` is checked before the source array is read. The
 * input is not mutated. Each pad slot stores the same `value` reference.
 *
 * @returns The padded array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `length` is present and is not a number, or when a real array omits `length`.
 * @throws {@link RangeError} When `length` is not a finite integer from 0 through `2^32 - 1`, the longest array allowed.
 */
export function padArrayEnd<Item>(
    padArrayEndArguments: PadArrayEndArgumentsType<Item>,
): Item[] | undefined {
    const resolved =
        readArgumentRecord<PadArrayEndArgumentsType<Item>>(
            padArrayEndArguments,
        );
    if (resolved === undefined) return undefined;

    const length = assertNonNegativeInteger({
        functionName: "padArrayEnd",
        name: "length",
        value: resolved.length,
    });
    if (length > maximumArrayLength) {
        throw rangeError({
            functionName: "padArrayEnd",
            name: "length",
            requirement: `an integer from 0 through ${maximumArrayLength}`,
            received: length,
        });
    }

    const array = readArray<Item>(resolved.array);
    if (array === undefined) return undefined;

    return padEnd({ array, length, value: resolved.value });
}

/**
 * Pads `array` on the right, or copies it when it is already long enough.
 *
 * @returns The new array.
 */
function padEnd<Item>({
    array,
    length,
    value,
}: {
    array: readonly Item[];
    length: number;
    value: Item;
}): Item[] {
    if (array.length >= length) return copyArray(array);

    const padding = new Array<Item>(length - array.length).fill(value);
    return copyArray(array).concat(padding);
}
