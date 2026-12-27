import type { GetMeanArgumentsType } from "./get-mean.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { readNumbers } from "../utils/numbers.util.js";

/**
 * Returns the arithmetic mean of the numbers in an array.
 *
 * The mean is the sum divided by the count. An empty array has no mean and
 * gives `undefined`. A one-item array gives that item. The input is not
 * mutated.
 *
 * @example
 * getMean([1, 2, 3, 4]) // 2.5
 * getMean({ array: [{ n: 1 }, { n: 4 }], by: "n" }) // 2.5
 * getMean([]) // undefined
 * @see {@link getMedian} Returns the middle number, not the average.
 * @see {@link getSum} Returns the total without dividing.
 * @see {@link getWeightedMean} Averages with a weight per item.
 * @see {@link getGeometricMean} Returns the geometric mean.
 * @see {@link getHarmonicMean} Returns the harmonic mean.
 * @see {@link findOutliers} Uses the mean for the z-score test.
 */
export function getMean(array: readonly number[]): number | undefined;
export function getMean<Item>(
    getMeanArguments: GetMeanArgumentsType<Item>,
): number | undefined;
export function getMean<Item>(
    input: readonly number[] | GetMeanArgumentsType<Item>,
): number | undefined {
    const source = readArrayArguments<GetMeanArgumentsType<Item>>(input);
    if (source.array.length === 0) return undefined;

    const total = readNumbers(source).reduce((sum, number) => sum + number, 0);

    return total / source.array.length;
}
