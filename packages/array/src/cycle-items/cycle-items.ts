import type { CycleItemsArgumentsType } from "./cycle-items.type.js";
import { readItem } from "../utils/array.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Takes `count` items, wrapping to the start.
 *
 * An empty array returns `[]` for any valid `count`, including a count
 * greater than `0`. `count` is checked when the argument is an arguments
 * object, before `array` is read. A result of more than 1,000,000 items
 * throws. A non-array `array` returns `undefined`.
 * A non-object argument returns `undefined`. The input is not mutated.
 *
 * @throws {@link TypeError} When `count` is not a number.
 * @throws {@link RangeError} When `count` is negative, fractional, or not finite, or when the result would have more than 1,000,000 items.
 */
export function cycleItems<Item>(
    cycleItemsArguments: CycleItemsArgumentsType<Item>,
): Item[] | undefined;
export function cycleItems(
    cycleItemsArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function cycleItems(cycleItemsArguments: object): unknown[] | undefined;
export function cycleItems(
    cycleItemsArguments: unknown,
): unknown[] | undefined {
    const resolved =
        readArgumentRecord<CycleItemsArgumentsType<unknown>>(
            cycleItemsArguments,
        );
    if (resolved === undefined) return undefined;

    const count = assertNonNegativeInteger({
        functionName: "cycleItems",
        name: "count",
        value: resolved.count,
    });
    const array = readArray(resolved.array);
    if (array === undefined) return undefined;

    assertResultCount({
        functionName: "cycleItems",
        name: "count",
        received: count,
        count: array.length === 0 ? 0 : count,
        results: "items",
    });
    return takeCycled({ array, count });
}

/**
 * @returns A new dense array. An empty source yields `[]`.
 */
function takeCycled({
    array,
    count,
}: {
    array: readonly unknown[];
    count: number;
}): unknown[] {
    if (array.length === 0 || count === 0) return [];

    const result: unknown[] = [];
    for (let index = 0; index < count; index += 1) {
        result.push(readItem({ array, index: index % array.length }));
    }

    return result;
}
