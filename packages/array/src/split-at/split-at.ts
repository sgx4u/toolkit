import type { SplitAtArgumentsType } from "./split-at.type.js";
import { copyRange } from "../utils/array.util.js";
import { assertFiniteNumber } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Splits an array into the items before `index` and the items from
 * `index` onward.
 *
 * A negative index counts from the end. The index is clamped into
 * `0..length`, including an index past either end. A finite non-integer
 * is truncated toward zero before that clamp. An index equal to the
 * length returns the dense copy and a new empty array. Both sides are
 * new arrays. Holes become `undefined`. The input is not mutated. A
 * non-array `array` returns `undefined`. A non-object argument returns
 * `undefined`. `index` is checked before `array`.
 *
 * @throws {@link TypeError} When `index` is not a number.
 * @throws {@link RangeError} When `index` is `NaN` or an infinity.
 */
export function splitAt<Item>(
    splitAtArguments: SplitAtArgumentsType<Item>,
): [Item[], Item[]] | undefined;
export function splitAt(
    splitAtArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function splitAt(
    splitAtArguments: object,
): [unknown[], unknown[]] | undefined;
export function splitAt(
    splitAtArguments: unknown,
): [unknown[], unknown[]] | undefined {
    const parsed =
        readArgumentRecord<SplitAtArgumentsType<unknown>>(splitAtArguments);
    if (parsed === undefined) return undefined;

    const index = Math.trunc(
        assertFiniteNumber({
            functionName: "splitAt",
            name: "index",
            value: parsed.index,
        }),
    );
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const splitIndex = clampSplitIndex({ index, length: array.length });
    return [
        copyRange({ array, start: 0, end: splitIndex }),
        copyRange({ array, start: splitIndex, end: array.length }),
    ];
}

/**
 * Clamps a truncated split index into `0..length`.
 *
 * A negative index counts from the end before the clamp.
 *
 * @param index - A finite integer, already truncated toward zero.
 * @returns An index from `0` through `length`.
 */
function clampSplitIndex({
    index,
    length,
}: {
    index: number;
    length: number;
}): number {
    const resolved = index < 0 ? length + index : index;
    if (resolved < 0) return 0;
    if (resolved > length) return length;

    return resolved;
}
