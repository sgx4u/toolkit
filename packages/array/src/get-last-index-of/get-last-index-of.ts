import type { GetLastIndexOfArgumentsType } from "./get-last-index-of.type.js";
import { readItem } from "../utils/array.util.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the last index of `value`, searching backward.
 *
 * Comparison is SameValueZero unless `equals` is set: `NaN` matches
 * `NaN`, and `-0` matches `0`. `fromIndex` defaults to the last index. A
 * negative index counts from the end. An index past the end starts at the
 * last index, so `Infinity` searches the whole array, as in
 * `Array#lastIndexOf`. An index that falls before the start, `-Infinity`
 * included, or any other non-integer returns `undefined`. A missing value returns `undefined`, not `-1`. A
 * hole is read as `undefined`. The array is not mutated. A non-array
 * `array`, or a non-object argument, returns `undefined`.
 *
 * @returns The last matching index at or before `fromIndex`, or `undefined` when there is no match.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function getLastIndexOf<Item>(
    getLastIndexOfArguments: GetLastIndexOfArgumentsType<Item>,
): number | undefined;
export function getLastIndexOf(
    getLastIndexOfArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function getLastIndexOf(
    getLastIndexOfArguments: object,
): number | undefined;
export function getLastIndexOf(
    getLastIndexOfArguments: unknown,
): number | undefined {
    const parsed = readArgumentRecord<GetLastIndexOfArgumentsType<unknown>>(
        getLastIndexOfArguments,
    );
    if (parsed === undefined) return undefined;

    const equals = resolveEquals(parsed.equals, "getLastIndexOf");
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const fromIndex = resolveBackwardStart({
        fromIndex: parsed.fromIndex,
        length: array.length,
    });
    if (fromIndex === undefined) return undefined;

    for (let index = fromIndex; index >= 0; index -= 1) {
        if (equals({ left: readItem({ array, index }), right: parsed.value })) {
            return index;
        }
    }

    return undefined;
}

/**
 * Resolves a backward search start.
 *
 * An omitted index starts at the last index. A negative index counts
 * from the end. An index past the end, `Infinity` included, starts at the
 * last index. A start before `0`, or any other non-integer, returns
 * `undefined`.
 *
 * @returns The first index to test, or `undefined` when the search cannot start.
 */
function resolveBackwardStart({
    fromIndex,
    length,
}: {
    fromIndex: unknown;
    length: number;
}): number | undefined {
    if (fromIndex === undefined) return length === 0 ? undefined : length - 1;
    if (typeof fromIndex !== "number") return undefined;
    // An infinite index is clamped as the native method does.
    if (!Number.isInteger(fromIndex) && Math.abs(fromIndex) !== Infinity) {
        return undefined;
    }

    let start = fromIndex;
    if (start >= length) {
        start = length - 1;
    } else if (start < 0) {
        start = length + start;
    }

    if (start < 0) return undefined;

    // `+ 0` turns `-0` into `0`.
    return start + 0;
}
