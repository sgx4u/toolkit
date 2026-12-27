import type { NormalizeValuesArgumentsType } from "./normalize-values.type.js";
import type { NumberSourceType } from "../types/number-source.type.js";
import { getMean } from "../get-mean/get-mean.js";
import { getStandardDeviation } from "../get-standard-deviation/get-standard-deviation.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { findExtent, readNumbers } from "../utils/numbers.util.js";

/**
 * Returns the numbers of an array scaled to a common range, in input order.
 *
 * The default method is `"min-max"`: the smallest value becomes `0` and the
 * largest becomes `1`. When every value is equal, every result is `0`.
 * `"z-score"` subtracts the mean and divides by the population standard
 * deviation. A standard deviation of `0` gives every result as `0`. An empty
 * array gives `[]`. A bare array of numbers is the same as `{ array }`. The
 * result is a new array, and the input is not mutated.
 *
 * @example
 * normalizeValues([1, 2, 3]) // [0, 0.5, 1]
 * normalizeValues({ array: [1, 2, 3], method: "z-score" }) // [-1.224744871391589, 0, 1.224744871391589]
 * normalizeValues([5, 5, 5]) // [0, 0, 0]
 * normalizeValues([]) // []
 * @see {@link getStandardDeviation} With `sample: false`, gives the spread the z-score uses.
 * @see {@link getMean} Gives the average the z-score subtracts.
 * @see {@link findOutliers} Flags values by a z-score or by quartiles.
 */
export function normalizeValues(array: readonly number[]): number[];
export function normalizeValues<Item>(
    normalizeValuesArguments: NormalizeValuesArgumentsType<Item>,
): number[];
export function normalizeValues<Item>(
    input: readonly number[] | NormalizeValuesArgumentsType<Item>,
): number[] {
    const source =
        readArrayArguments<NormalizeValuesArgumentsType<Item>>(input);
    if (source.array.length === 0) return [];

    const numbers = readNumbers(source as NumberSourceType<Item>);

    return source.method === "z-score"
        ? scaleByZScore(numbers)
        : scaleByMinMax(numbers);
}

/** Maps the smallest value to 0 and the largest to 1. Equal values give 0. */
function scaleByMinMax(numbers: readonly number[]): number[] {
    const { smallest, largest } = findExtent(numbers);
    const span = largest - smallest;
    if (span === 0) return numbers.map(() => 0);

    return numbers.map((number) => (number - smallest) / span);
}

/** Population z-scores. A zero deviation gives every result as 0. */
function scaleByZScore(numbers: readonly number[]): number[] {
    const mean = getMean(numbers)!;
    const deviation = getStandardDeviation({ array: numbers, sample: false })!;
    if (deviation === 0) return numbers.map(() => 0);

    return numbers.map((number) => (number - mean) / deviation);
}
