import type {
    GetWindowAggregatesArgumentsType,
    WindowAggregateNameType,
} from "./get-window-aggregates.type.js";
import type { WindowAggregateType } from "../types/aggregate.type.js";
import {
    assertChoice,
    choiceList,
    rangeError,
    typeError,
} from "../utils/errors.util.js";
import { assertPositiveInteger } from "../utils/number.util.js";
import { meanOf, readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { assertItemCount } from "../utils/result-limit.util.js";

/** Names `getWindowAggregates` accepts besides a function. */
const windowAggregateNames = ["sum", "mean", "min", "max"] as const;

/**
 * Returns a value for each sliding window.
 *
 * `end` is exclusive, so it is `start + items.length`. Each window's `items`
 * is a new array. Named aggregates require finite numbers. A function
 * receives a copy of the window items, so changing it does not change the
 * stored `items`.
 *
 * Each window copies its items, so with `partial` the result holds about
 * `length * min(size, length)` items. A call whose windows would hold more
 * than 10,000,000 items in all throws `RangeError` before building any.
 *
 * An empty array returns `undefined`. A non-empty array that cannot fit a
 * window (`partial: false` and `length < size`) returns an empty array.
 * A value that is not an arguments object, or whose `array` is not an array,
 * returns `undefined`.
 *
 * An invalid `size`, `step`, `aggregate`, or `partial` throws before the array
 * is checked.
 *
 * @returns The windows, `[]` when none fit, or `undefined` when `array` is missing or empty.
 * @throws {@link TypeError} When `size` or `step` is not a number, when `partial` is not a boolean, or when a named aggregate sees a value that is not a finite number.
 * @throws {@link RangeError} When `size` or `step` is not a positive integer, when `aggregate` is not `"sum"`, `"mean"`, `"min"`, `"max"`, or a function, or when the windows would hold more than 10,000,000 items in all.
 */
export function getWindowAggregates<Item, Result>(
    getWindowAggregatesArguments: GetWindowAggregatesArgumentsType<
        Item,
        Result
    >,
): WindowAggregateType<Item, Result>[] | undefined;
export function getWindowAggregates(
    input: unknown,
): WindowAggregateType<unknown, unknown>[] | undefined;
export function getWindowAggregates(
    input: unknown,
): WindowAggregateType<unknown, unknown>[] | undefined {
    const getWindowAggregatesArguments =
        readArgumentRecord<GetWindowAggregatesArgumentsType<unknown, unknown>>(
            input,
        );
    if (getWindowAggregatesArguments === undefined) return undefined;

    const size = assertPositiveInteger({
        functionName: "getWindowAggregates",
        name: "size",
        value: getWindowAggregatesArguments.size,
    });
    const step =
        getWindowAggregatesArguments.step === undefined
            ? 1
            : assertPositiveInteger({
                  functionName: "getWindowAggregates",
                  name: "step",
                  value: getWindowAggregatesArguments.step,
              });
    const aggregate = readAggregate(getWindowAggregatesArguments.aggregate);
    if (
        getWindowAggregatesArguments.partial !== undefined &&
        typeof getWindowAggregatesArguments.partial !== "boolean"
    ) {
        throw typeError({
            functionName: "getWindowAggregates",
            name: "partial",
            requirement: "a boolean",
            received: getWindowAggregatesArguments.partial,
        });
    }

    const partial = getWindowAggregatesArguments.partial !== false;
    const array = readArray(getWindowAggregatesArguments.array);
    if (array === undefined || array.length === 0) return undefined;

    assertItemCount({
        functionName: "getWindowAggregates",
        name: "size",
        received: size,
        itemCount: countWindowItems({
            length: array.length,
            size,
            step,
            partial,
        }),
        results: "windows",
    });
    return slide({ array, size, step, partial, aggregate });
}

/**
 * @throws {@link RangeError} When `aggregate` is not a supported name or a function.
 */
function readAggregate(
    aggregate: unknown,
): WindowAggregateNameType | ((items: unknown[]) => unknown) {
    if (typeof aggregate === "function") {
        return aggregate as (items: unknown[]) => unknown;
    }

    if (aggregate === undefined) {
        throw rangeError({
            functionName: "getWindowAggregates",
            name: "aggregate",
            requirement: `${choiceList(windowAggregateNames)}, or a function`,
            received: aggregate,
        });
    }

    assertChoice({
        functionName: "getWindowAggregates",
        name: "aggregate",
        value: aggregate,
        choices: windowAggregateNames,
    });
    return aggregate as WindowAggregateNameType;
}

/**
 * Each window copies its items, so with `partial` the result holds about
 * `length * min(size, length)` items. Counting them first, the same way
 * {@link slide} walks the windows, lets a call that would run out of memory
 * throw instead.
 *
 * @param length - The array length. More than 0.
 * @returns The number of items across all the windows.
 */
function countWindowItems({
    length,
    size,
    step,
    partial,
}: {
    length: number;
    size: number;
    step: number;
    partial: boolean;
}): number {
    let itemCount = 0;
    for (let start = 0; start < length; start += step) {
        const windowLength = Math.min(size, length - start);
        if (windowLength < size && !partial) {
            break;
        }

        itemCount += windowLength;
    }

    return itemCount;
}

/**
 * @param array - A non-empty array.
 * @returns The windows that fit. Empty when none fit.
 */
function slide({
    array,
    size,
    step,
    partial,
    aggregate,
}: {
    array: readonly unknown[];
    size: number;
    step: number;
    partial: boolean;
    aggregate: WindowAggregateNameType | ((items: unknown[]) => unknown);
}): WindowAggregateType<unknown, unknown>[] {
    const windows: WindowAggregateType<unknown, unknown>[] = [];
    for (let start = 0; start < array.length; start += step) {
        const end = Math.min(start + size, array.length);
        if (end - start < size && !partial) {
            break;
        }

        const items: unknown[] = [];
        for (let index = start; index < end; index += 1) {
            items.push(array[index]);
        }

        windows.push({
            start,
            end,
            items,
            value: aggregateWindow({ aggregate, items }),
        });
    }

    return windows;
}

/**
 * @param items - The window. A new array, and not empty.
 */
function aggregateWindow({
    aggregate,
    items,
}: {
    aggregate: WindowAggregateNameType | ((items: unknown[]) => unknown);
    items: unknown[];
}): unknown {
    // A copy, so a callback that sorts or edits its argument cannot change
    // the `items` stored in the window.
    if (typeof aggregate === "function") return aggregate([...items]);

    const values = readFiniteNumbers({
        functionName: "getWindowAggregates",
        array: items,
        by: undefined,
        itemRequirement: "finite numbers for a named aggregate",
    }).map((sample) => sample.value);
    if (aggregate === "sum") return sumValues(values);
    if (aggregate === "mean") return meanOf(values);
    if (aggregate === "min") return extreme({ values, direction: "min" });

    return extreme({ values, direction: "max" });
}

/**
 * @param values - Finite numbers. Not empty.
 */
function sumValues(values: readonly number[]): number {
    let total = 0;
    for (const value of values) {
        total += value;
    }

    return total;
}

/**
 * @param values - Finite numbers. Not empty.
 * @param direction - Which extreme to keep. Ties keep the earlier value.
 */
function extreme({
    values,
    direction,
}: {
    values: readonly number[];
    direction: "min" | "max";
}): number {
    let champion = values[0] as number;
    for (let index = 1; index < values.length; index += 1) {
        const candidate = values[index] as number;
        if (direction === "min" ? candidate < champion : candidate > champion) {
            champion = candidate;
        }
    }

    return champion;
}
