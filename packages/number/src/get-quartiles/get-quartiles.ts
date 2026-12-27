import type {
    GetQuartilesArgumentsType,
    QuartilesType,
} from "./get-quartiles.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import {
    interpolatePercentile,
    readNumbers,
    sortNumbers,
} from "../utils/numbers.util.js";

/**
 * Returns the quartiles of the numbers in an array and their interquartile
 * range.
 *
 * The points are the 25th, 50th and 75th percentiles, interpolated as
 * {@link getPercentile} does by default. An empty array gives `undefined`. The
 * input is not mutated.
 *
 * @example
 * getQuartiles([1, 2, 3, 4, 5]) // { lower: 2, median: 3, upper: 4, interquartileRange: 2 }
 * getQuartiles([]) // undefined
 * @see {@link getPercentile} Returns any one percentile.
 * @see {@link findOutliers} Uses the quartiles to find outliers.
 */
export function getQuartiles(
    array: readonly number[],
): QuartilesType | undefined;
export function getQuartiles<Item>(
    getQuartilesArguments: GetQuartilesArgumentsType<Item>,
): QuartilesType | undefined;
export function getQuartiles<Item>(
    input: readonly number[] | GetQuartilesArgumentsType<Item>,
): QuartilesType | undefined {
    const source = readArrayArguments<GetQuartilesArgumentsType<Item>>(input);
    if (source.array.length === 0) return undefined;

    const sorted = sortNumbers(readNumbers(source));
    const lower = interpolatePercentile(sorted, 25);
    const median = interpolatePercentile(sorted, 50);
    const upper = interpolatePercentile(sorted, 75);

    return { lower, median, upper, interquartileRange: upper - lower };
}
