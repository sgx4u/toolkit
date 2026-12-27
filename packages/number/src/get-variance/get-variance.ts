import type { GetVarianceArgumentsType } from "./get-variance.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { readNumbers } from "../utils/numbers.util.js";

/**
 * Returns the variance of the numbers in an array.
 *
 * The default is the sample variance, the squared distances from the mean
 * divided by `n - 1`. `sample: false` gives the population variance, divided by
 * `n`. The result is `undefined` for an empty array, and for fewer than two
 * items when `sample` is `true`; with `sample: false` one item gives `0`. The
 * input is not mutated.
 *
 * @decision The mean is a running mean, so equal numbers give exactly `0`.
 * @example
 * getVariance([1, 2, 3]) // 1
 * getVariance({ array: [1, 2, 3], sample: false }) // 2 / 3
 * getVariance([5]) // undefined
 * getVariance({ array: [5], sample: false }) // 0
 * @see {@link getStandardDeviation} The square root of the variance.
 * @see {@link getMean} The average the variance is measured around.
 * @see {@link getCorrelation} Measures how closely two values move together.
 * @see {@link getLinearRegression} Fits the least-squares line of two values.
 */
export function getVariance(array: readonly number[]): number | undefined;
export function getVariance<Item>(
    getVarianceArguments: GetVarianceArgumentsType<Item>,
): number | undefined;
export function getVariance<Item>(
    input: readonly number[] | GetVarianceArgumentsType<Item>,
): number | undefined {
    const source = readArrayArguments<GetVarianceArgumentsType<Item>>(input);
    const { array, sample = true } = source;
    if (array.length < (sample ? 2 : 1)) return undefined;

    // Welford's running mean keeps equal numbers at a distance of exactly 0.
    let mean = 0;
    let squaredDistances = 0;
    for (const [index, number] of readNumbers<Item>(source).entries()) {
        const distance = number - mean;
        mean += distance / (index + 1);
        squaredDistances += distance * (number - mean);
    }

    return squaredDistances / (sample ? array.length - 1 : array.length);
}
