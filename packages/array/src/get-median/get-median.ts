import type { GetMedianArgumentsType } from "./get-median.type.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns the median of the numbers in the array.
 *
 * The numbers are sorted on a copy. An odd count returns the middle number.
 * An even count returns the mean of the two central numbers. An empty array
 * returns `undefined`. A value that is not an arguments object, or whose `array`
 * is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The median, or `undefined` when there is nothing to rank.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, or when an item or `by` result is not a finite number.
 */
export function getMedian<Item>(array: readonly Item[]): number | undefined;
export function getMedian<Item>(
    getMedianArguments: GetMedianArgumentsType<Item>,
): number | undefined;
export function getMedian(input: unknown): number | undefined;
export function getMedian(input: unknown): number | undefined {
    const values = finiteValues(input);
    if (values === undefined || values.length === 0) return undefined;

    const sorted = values.slice().sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) return sorted[middle] as number;

    const lower = sorted[middle - 1] as number;
    const upper = sorted[middle] as number;
    // Two values near the largest number overflow when added, so halve each
    // one instead. The sum stays the first choice: it is exact for tiny values.
    const sum = lower + upper;
    return Number.isFinite(sum) ? sum / 2 : lower / 2 + upper / 2;
}

/**
 * @returns The finite numbers, an empty array, or `undefined` when `array` is not an array.
 */
function finiteValues(input: unknown): number[] | undefined {
    const getMedianArguments =
        readArrayArguments<GetMedianArgumentsType<unknown>>(input);
    if (getMedianArguments === undefined) return undefined;

    if (getMedianArguments.by !== undefined) {
        assertIteratee({
            functionName: "getMedian",
            name: "by",
            value: getMedianArguments.by,
        });
    }

    const array = readArray(getMedianArguments.array);
    if (array === undefined) return undefined;

    return readFiniteNumbers({
        functionName: "getMedian",
        array,
        by: getMedianArguments.by,
    }).map((sample) => sample.value);
}
