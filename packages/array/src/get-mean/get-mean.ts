import type { GetMeanArgumentsType } from "./get-mean.type.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { meanOf, readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns the arithmetic mean of the numbers in the array.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The mean, or `undefined` when there is nothing to average.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, or when an item or `by` result is not a finite number.
 */
export function getMean<Item>(array: readonly Item[]): number | undefined;
export function getMean<Item>(
    getMeanArguments: GetMeanArgumentsType<Item>,
): number | undefined;
export function getMean(input: unknown): number | undefined;
export function getMean(input: unknown): number | undefined {
    const getMeanArguments =
        readArrayArguments<GetMeanArgumentsType<unknown>>(input);
    if (getMeanArguments === undefined) return undefined;

    if (getMeanArguments.by !== undefined) {
        assertIteratee({
            functionName: "getMean",
            name: "by",
            value: getMeanArguments.by,
        });
    }

    const array = readArray(getMeanArguments.array);
    if (array === undefined) return undefined;

    const samples = readFiniteNumbers({
        functionName: "getMean",
        array,
        by: getMeanArguments.by,
    });
    if (samples.length === 0) return undefined;

    return meanOf(samples.map((sample) => sample.value));
}
