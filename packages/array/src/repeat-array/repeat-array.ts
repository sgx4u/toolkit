import type { RepeatArrayArgumentsType } from "./repeat-array.type.js";
import { readItem } from "../utils/array.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Concatenates `count` shallow copies of an array.
 *
 * `count` is checked when the argument is an arguments object, before `array`
 * is read. A non-array `array` returns `undefined`. A non-object argument
 * returns `undefined`. `count` of `0` returns `[]`. `count` of `1` returns
 * a shallow copy, not the same array. The input is not mutated.
 *
 * @throws {@link TypeError} When `count` is not a number.
 * @throws {@link RangeError} When `count` is negative, fractional, or not finite.
 */
export function repeatArray<Item>(
    repeatArrayArguments: RepeatArrayArgumentsType<Item>,
): Item[] | undefined;
export function repeatArray(
    repeatArrayArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function repeatArray(
    repeatArrayArguments: object,
): unknown[] | undefined;
export function repeatArray(
    repeatArrayArguments: unknown,
): unknown[] | undefined {
    const resolved =
        readArgumentRecord<RepeatArrayArgumentsType<unknown>>(
            repeatArrayArguments,
        );
    if (resolved === undefined) return undefined;

    const count = assertNonNegativeInteger({
        functionName: "repeatArray",
        name: "count",
        value: resolved.count,
    });
    const array = readArray(resolved.array);
    if (array === undefined) return undefined;

    return repeatCopies({ array, count });
}

/**
 * @returns A new dense array.
 */
function repeatCopies({
    array,
    count,
}: {
    array: readonly unknown[];
    count: number;
}): unknown[] {
    const result: unknown[] = [];
    for (let copy = 0; copy < count; copy += 1) {
        for (let index = 0; index < array.length; index += 1) {
            result.push(readItem({ array, index }));
        }
    }

    return result;
}
