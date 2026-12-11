import type { GetStandardDeviationArgumentsType } from "./get-standard-deviation.type.js";
import { readVariance } from "../utils/variance.util.js";

/**
 * Returns the standard deviation of the numbers in the array.
 *
 * This is the square root of {@link getVariance} with the same `sample`
 * rule. When the variance is `undefined`, the result is `undefined`. The
 * rounding error of the mean is corrected, so equal values return exactly
 * `0`.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` or `sample` throws `TypeError` before the array is checked.
 *
 * @returns The standard deviation, or `undefined` when it cannot be computed.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `sample` is not a boolean, or when an item or `by` result is not a finite number.
 */
export function getStandardDeviation<Item>(
    array: readonly Item[],
): number | undefined;
export function getStandardDeviation<Item>(
    getStandardDeviationArguments: GetStandardDeviationArgumentsType<Item>,
): number | undefined;
export function getStandardDeviation(input: unknown): number | undefined;
export function getStandardDeviation(input: unknown): number | undefined {
    return readVariance({
        functionName: "getStandardDeviation",
        input,
        root: true,
    });
}
