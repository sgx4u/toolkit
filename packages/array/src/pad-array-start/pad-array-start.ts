import type { PadArrayStartArgumentsType } from "./pad-array-start.type.js";
import { copyArray } from "../utils/array.util.js";
import { rangeError } from "../utils/errors.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/** The longest array the language allows, `2^32 - 1`. */
const maximumArrayLength = 4_294_967_295;

/**
 * Pads the start of a copy until it reaches `length`.
 *
 * A source that is already at least `length` returns a shallow copy.
 * A present `length` is checked before the source array is read. The
 * input is not mutated. Adding more than 1,000,000 pad items throws. Each pad slot stores the same `value` reference.
 *
 * @returns The padded array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `length` is missing or is not a number, even when `array` is not an array.
 * @throws {@link RangeError} When `length` is not a finite integer from 0 through `2^32 - 1`, the longest array allowed, or when it would add more than 1,000,000 pad items.
 */
export function padArrayStart<Item>(
    padArrayStartArguments: PadArrayStartArgumentsType<Item>,
): Item[] | undefined;
export function padArrayStart(
    padArrayStartArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function padArrayStart(
    padArrayStartArguments: object,
): unknown[] | undefined;
export function padArrayStart(
    padArrayStartArguments: unknown,
): unknown[] | undefined {
    const resolved = readArgumentRecord<PadArrayStartArgumentsType<unknown>>(
        padArrayStartArguments,
    );
    if (resolved === undefined) return undefined;

    const length = assertNonNegativeInteger({
        functionName: "padArrayStart",
        name: "length",
        value: resolved.length,
    });
    if (length > maximumArrayLength) {
        throw rangeError({
            functionName: "padArrayStart",
            name: "length",
            requirement: `an integer from 0 through ${maximumArrayLength}`,
            received: length,
        });
    }

    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    assertResultCount({
        functionName: "padArrayStart",
        name: "length",
        received: length,
        count: length - array.length,
        results: "pad items",
    });
    return padStart({ array, length, value: resolved.value });
}

/**
 * Pads `array` on the left, or copies it when it is already long enough.
 *
 * @returns The new array.
 */
function padStart<Item>({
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
    return padding.concat(copyArray(array));
}
