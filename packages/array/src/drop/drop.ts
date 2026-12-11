import type { DropArgumentsType } from "./drop.type.js";
import { copyRange } from "../utils/array.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the items after skipping the first `count` items.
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
export function drop<Item>(
    dropArguments: DropArgumentsType<Item>,
): Item[] | undefined;
export function drop(
    dropArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function drop(dropArguments: object): unknown[] | undefined;
export function drop(dropArguments: unknown): unknown[] | undefined {
    const parsed =
        readArgumentRecord<DropArgumentsType<unknown>>(dropArguments);
    if (parsed === undefined) return undefined;

    const count = assertNonNegativeInteger({
        functionName: "drop",
        name: "count",
        value: parsed.count,
    });
    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    return copyRange({
        array,
        start: Math.min(count, array.length),
        end: array.length,
    });
}
