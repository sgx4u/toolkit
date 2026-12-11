import type { CreateTimesArgumentsType } from "./create-times.type.js";
import { typeError } from "../utils/errors.util.js";
import { assertFunction } from "../utils/iteratee.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Builds `[0, 1, ..., count - 1]`, or the mapped values.
 *
 * `count` of `0` returns `[]`, and a `count` above 1,000,000 throws. A present `mapper` that is not a function
 * throws. This function never returns `undefined`.
 *
 * @throws {@link TypeError} When `count` is not a number, when the argument is not an object, or when `mapper` is present and is not a function.
 * @throws {@link RangeError} When `count` is negative, fractional, or not finite, or when the result would have more than 1,000,000 items.
 */
export function createTimes(createTimesArguments: { count: number }): number[];
export function createTimes<Item>(
    createTimesArguments: CreateTimesArgumentsType<Item>,
): Item[];
export function createTimes(createTimesArguments: unknown): unknown[] {
    if (
        createTimesArguments === null ||
        typeof createTimesArguments !== "object" ||
        Array.isArray(createTimesArguments)
    ) {
        throw typeError({
            functionName: "createTimes",
            name: "count",
            requirement: "a finite integer greater than or equal to 0",
            received: createTimesArguments,
        });
    }

    const resolved = createTimesArguments as CreateTimesArgumentsType<unknown>;
    const count = assertNonNegativeInteger({
        functionName: "createTimes",
        name: "count",
        value: resolved.count,
    });
    if (resolved.mapper !== undefined) {
        assertFunction({
            functionName: "createTimes",
            name: "mapper",
            value: resolved.mapper,
        });
    }

    assertResultCount({
        functionName: "createTimes",
        name: "count",
        received: count,
        count: count,
        results: "items",
    });
    const mapper = resolved.mapper;
    const result: unknown[] = [];
    for (let index = 0; index < count; index += 1) {
        result.push(mapper === undefined ? index : mapper(index));
    }

    return result;
}
