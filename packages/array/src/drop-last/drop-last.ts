import type { DropLastArgumentsType } from "./drop-last.type.js";
import { copyRange } from "../utils/array.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the items before the last `count` items.
 *
 * Skipping more items than the array holds returns a new empty array.
 * `count` of `0` returns a copy of every item. The result is a new dense
 * array, so a hole becomes `undefined`. The input is not mutated. A
 * non-array `array` returns `undefined`. A non-object argument returns
 * `undefined`. When the argument is an arguments object, `count` is checked
 * before `array`.
 *
 * @throws {@link TypeError} When `count` is not a number.
 * @throws {@link RangeError} When `count` is negative, fractional, or not finite.
 */
export function dropLast<Item>(
    dropLastArguments: DropLastArgumentsType<Item>,
): Item[] | undefined;
export function dropLast(
    dropLastArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function dropLast(dropLastArguments: object): unknown[] | undefined;
export function dropLast(dropLastArguments: unknown): unknown[] | undefined {
    const parsed =
        readArgumentRecord<DropLastArgumentsType<unknown>>(dropLastArguments);
    if (parsed === undefined) return undefined;

    const count = assertNonNegativeInteger({
        functionName: "dropLast",
        name: "count",
        value: parsed.count,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    return copyRange({
        array,
        start: 0,
        end: Math.max(0, array.length - count),
    });
}
