import type { GetSumArgumentsType } from "./get-sum.type.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns the sum of the numbers in the array.
 *
 * An empty array returns `0`. Items are added in order, so a sum, or a
 * partial sum on the way, past `Number.MAX_VALUE` gives `Infinity` or
 * `-Infinity`, not an error. A value that is not an arguments object, or whose
 * `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The sum, `0` for an empty array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, or when an item or `by` result is not a finite number.
 */
export function getSum<Item>(array: readonly Item[]): number | undefined;
export function getSum<Item>(
    getSumArguments: GetSumArgumentsType<Item>,
): number | undefined;
export function getSum(input: unknown): number | undefined;
export function getSum(input: unknown): number | undefined {
    const getSumArguments =
        readNumericArguments<GetSumArgumentsType<unknown>>(input);
    if (getSumArguments === undefined) return undefined;

    const samples = readFiniteNumbers({
        functionName: "getSum",
        array: getSumArguments.array,
        by: getSumArguments.by,
    });
    let total = 0;
    for (const sample of samples) {
        total += sample.value;
    }

    return total;
}

/**
 * @returns ArgumentRecord with an array, or `undefined`.
 */
function readNumericArguments<
    ArgumentRecord extends { array: readonly unknown[]; by?: unknown },
>(
    input: unknown,
): (ArgumentRecord & { array: readonly unknown[] }) | undefined {
    const getSumArguments = readArrayArguments<ArgumentRecord>(input);
    if (getSumArguments === undefined) return undefined;

    if (getSumArguments.by !== undefined) {
        assertIteratee({
            functionName: "getSum",
            name: "by",
            value: getSumArguments.by,
        });
    }

    const array = readArray(getSumArguments.array);
    if (array === undefined) return undefined;

    return getSumArguments;
}
