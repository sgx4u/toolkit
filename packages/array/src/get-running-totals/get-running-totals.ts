import type { GetRunningTotalsArgumentsType } from "./get-running-totals.type.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns the inclusive prefix sums of the numbers in the array.
 *
 * A total past `Number.MAX_VALUE` is `Infinity` or `-Infinity`, not an
 * error, and the totals after it stay infinite.
 *
 * An empty array returns `undefined`, not an empty array. A value that is
 * not an arguments object, or whose `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns A new array of prefix sums, or `undefined` when there is nothing to add.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, or when an item or `by` result is not a finite number.
 */
export function getRunningTotals<Item>(
    array: readonly Item[],
): number[] | undefined;
export function getRunningTotals<Item>(
    getRunningTotalsArguments: GetRunningTotalsArgumentsType<Item>,
): number[] | undefined;
export function getRunningTotals(input: unknown): number[] | undefined;
export function getRunningTotals(input: unknown): number[] | undefined {
    const getRunningTotalsArguments =
        readArrayArguments<GetRunningTotalsArgumentsType<unknown>>(input);
    if (getRunningTotalsArguments === undefined) return undefined;

    if (getRunningTotalsArguments.by !== undefined) {
        assertIteratee({
            functionName: "getRunningTotals",
            name: "by",
            value: getRunningTotalsArguments.by,
        });
    }

    const array = readArray(getRunningTotalsArguments.array);
    if (array === undefined) return undefined;

    const samples = readFiniteNumbers({
        functionName: "getRunningTotals",
        array,
        by: getRunningTotalsArguments.by,
    });
    if (samples.length === 0) return undefined;

    const totals: number[] = [];
    let total = 0;
    for (const sample of samples) {
        total += sample.value;
        totals.push(total);
    }

    return totals;
}
