import type { RepeatItemArgumentsType } from "./repeat-item.type.js";
import { typeError } from "../utils/errors.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns `count` copies of the same item reference.
 *
 * `count` of `0` returns `[]`, and a `count` above 1,000,000 throws. Objects
 * are not cloned. This function never
 * returns `undefined`.
 *
 * @throws {@link TypeError} When `count` is not a number, or when the argument is not an object.
 * @throws {@link RangeError} When `count` is negative, fractional, or not finite, or when the result would have more than 1,000,000 items.
 */
export function repeatItem<Item>(
    repeatItemArguments: RepeatItemArgumentsType<Item>,
): Item[];
export function repeatItem(repeatItemArguments: unknown): unknown[] {
    if (
        repeatItemArguments === null ||
        typeof repeatItemArguments !== "object" ||
        Array.isArray(repeatItemArguments)
    ) {
        throw typeError({
            functionName: "repeatItem",
            name: "count",
            requirement: "a finite integer greater than or equal to 0",
            received: repeatItemArguments,
        });
    }

    const resolved = repeatItemArguments as RepeatItemArgumentsType<unknown>;
    const count = assertNonNegativeInteger({
        functionName: "repeatItem",
        name: "count",
        value: resolved.count,
    });
    assertResultCount({
        functionName: "repeatItem",
        name: "count",
        received: count,
        count: count,
        results: "items",
    });
    const result: unknown[] = [];
    for (let index = 0; index < count; index += 1) {
        result.push(resolved.item);
    }

    return result;
}
