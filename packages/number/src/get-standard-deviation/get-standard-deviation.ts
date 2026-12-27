import type { GetStandardDeviationArgumentsType } from "./get-standard-deviation.type.js";
import { getVariance } from "../get-variance/get-variance.js";
import { readArrayArguments } from "../utils/arguments.util.js";

/**
 * Returns the standard deviation of the numbers in an array.
 *
 * It is the square root of {@link getVariance} with the same `sample` rule, so
 * the result is `undefined` where the variance is: for an empty array, and for
 * a one-item array with the default `sample: true`. With `sample: false` one
 * item gives `0`. The input is not mutated.
 *
 * @example
 * getStandardDeviation([1, 2, 3]) // 1
 * getStandardDeviation({ array: [2, 4, 4, 4, 5, 5, 7, 9], sample: false }) // 2
 * getStandardDeviation([5]) // undefined
 * @see {@link getVariance} Is the same measure before the square root.
 * @see {@link findOutliers} Uses the sample standard deviation for the z-score test.
 * @see {@link normalizeValues} Scales values with a z-score or onto 0 through 1.
 */
export function getStandardDeviation(
    array: readonly number[],
): number | undefined;
export function getStandardDeviation<Item>(
    getStandardDeviationArguments: GetStandardDeviationArgumentsType<Item>,
): number | undefined;
export function getStandardDeviation<Item>(
    input: readonly number[] | GetStandardDeviationArgumentsType<Item>,
): number | undefined {
    const variance = getVariance(
        readArrayArguments<GetStandardDeviationArgumentsType<Item>>(input),
    );

    return variance === undefined ? undefined : Math.sqrt(variance);
}
