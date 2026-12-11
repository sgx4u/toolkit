import type { SliceArrayArgumentsType } from "./slice-array.type.js";
import { copyRange } from "../utils/array.util.js";
import { assertFiniteNumber } from "../utils/number.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns a dense copy of an array slice.
 *
 * Indexes follow `Array#slice`: a negative index counts from the end and
 * is clamped, and a finite non-integer is truncated toward zero. Omitted
 * `start` is `0`. Omitted `end` is the array length. A hole becomes
 * `undefined`. The input is not mutated. A non-array `array` returns
 * `undefined`. A non-object argument returns `undefined`. When `start` or
 * `end` is present, it is checked before `array`.
 *
 * A bare array is the same as `{ array }`.
 *
 * @returns A new array of the slice, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `start` or `end` is present and is not a number.
 * @throws {@link RangeError} When `start` or `end` is `NaN` or an infinity.
 */
export function sliceArray<Item>(array: readonly Item[]): Item[] | undefined;
export function sliceArray<Item>(
    sliceArrayArguments: SliceArrayArgumentsType<Item>,
): Item[] | undefined;
export function sliceArray(
    sliceArrayArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function sliceArray(sliceArrayArguments: object): unknown[] | undefined;
export function sliceArray(
    sliceArrayArguments: unknown,
): unknown[] | undefined {
    const parsed =
        readArrayArguments<SliceArrayArgumentsType<unknown>>(
            sliceArrayArguments,
        );
    if (parsed === undefined) return undefined;

    const start = readSliceBound({ name: "start", value: parsed.start });
    const end = readSliceBound({ name: "end", value: parsed.end });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    return copyRange({
        array,
        start: clampSliceBound({ bound: start ?? 0, length: array.length }),
        end: clampSliceBound({
            bound: end ?? array.length,
            length: array.length,
        }),
    });
}

/**
 * Reads an omitted or finite slice bound.
 *
 * `undefined` means the caller omitted the bound. A finite number is
 * truncated toward zero. A non-number throws a type error. `NaN` and
 * infinities throw a range error.
 */
function readSliceBound({
    name,
    value,
}: {
    name: string;
    value: unknown;
}): number | undefined {
    if (value === undefined) return undefined;

    return Math.trunc(
        assertFiniteNumber({ functionName: "sliceArray", name, value }),
    );
}

/**
 * Clamps a slice bound the way `Array#slice` does.
 *
 * A negative bound counts from the end. The result is in `0..length`.
 */
function clampSliceBound({
    bound,
    length,
}: {
    bound: number;
    length: number;
}): number {
    if (bound < 0) return Math.max(length + bound, 0);

    return Math.min(bound, length);
}
