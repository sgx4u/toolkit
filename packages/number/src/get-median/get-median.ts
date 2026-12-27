import type { GetMedianArgumentsType } from "./get-median.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { readNumbers, sortNumbers } from "../utils/numbers.util.js";

/**
 * Returns the median of the numbers in an array.
 *
 * An odd count gives the middle number. An even count gives the mean of the two
 * middle numbers. A one-item array gives that item. An empty array has no
 * median and gives `undefined`. The numbers are sorted on a copy, so the input
 * keeps its order.
 *
 * @example
 * getMedian([3, 1, 2]) // 2
 * getMedian([1, 2, 3, 4]) // 2.5
 * getMedian([]) // undefined
 * @see {@link getMean} Returns the average, not the middle number.
 * @see {@link getPercentile} Returns any rank, and `50` is the median.
 * @see {@link findOutliers} Reads values the same way.
 */
export function getMedian(array: readonly number[]): number | undefined;
export function getMedian<Item>(
    getMedianArguments: GetMedianArgumentsType<Item>,
): number | undefined;
export function getMedian<Item>(
    input: readonly number[] | GetMedianArgumentsType<Item>,
): number | undefined {
    const source = readArrayArguments<GetMedianArgumentsType<Item>>(input);
    if (source.array.length === 0) return undefined;

    const sorted = sortNumbers(readNumbers(source));
    const middle = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) return sorted[middle]!;

    return (sorted[middle - 1]! + sorted[middle]!) / 2;
}
