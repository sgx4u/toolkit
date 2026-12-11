import type { TakeLastArgumentsType } from "./take-last.type.js";
import { copyRange } from "../utils/array.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the last `count` items, or fewer when the array is shorter.
 *
 * `count` of `0` returns a new empty array. The kept items stay in their
 * original order. The result is a new dense array, so a hole becomes
 * `undefined`. The input is not mutated. A non-array `array` returns
 * `undefined`. A non-object argument returns `undefined`. When the
 * argument is an arguments object, `count` is checked before `array`.
 *
 * @throws {@link TypeError} When `count` is not a number.
 * @throws {@link RangeError} When `count` is negative, fractional, or not finite.
 */
export function takeLast<Item>(
    takeLastArguments: TakeLastArgumentsType<Item>,
): Item[] | undefined;
export function takeLast(
    takeLastArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function takeLast(takeLastArguments: object): unknown[] | undefined;
export function takeLast(takeLastArguments: unknown): unknown[] | undefined {
    const parsed =
        readArgumentRecord<TakeLastArgumentsType<unknown>>(takeLastArguments);
    if (parsed === undefined) return undefined;

    const count = assertNonNegativeInteger({
        functionName: "takeLast",
        name: "count",
        value: parsed.count,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    return copyRange({
        array,
        start: Math.max(0, array.length - count),
        end: array.length,
    });
}
