import type { FindOutliersArgumentsType } from "./find-outliers.type.js";
import type { NumberSourceType } from "../types/number-source.type.js";
import { getMean } from "../get-mean/get-mean.js";
import { getQuartiles } from "../get-quartiles/get-quartiles.js";
import { getStandardDeviation } from "../get-standard-deviation/get-standard-deviation.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { numberError } from "../utils/number.util.js";
import { readNumbers } from "../utils/numbers.util.js";

/**
 * Returns the items whose value is an outlier, in input order.
 *
 * The value is read the way {@link getMedian}, {@link getPercentile} and
 * {@link getStandardDeviation} read it: the items themselves, or `by`. The
 * default method is `"iqr"`: Tukey fences at `Q1 - threshold * IQR` and
 * `Q3 + threshold * IQR`, with `threshold` 1.5, and with `Q1` and `Q3` the
 * 25th and 75th percentiles {@link getPercentile} returns. `"z-score"` flags
 * a value when `|value - mean| / standardDeviation` is above `threshold`,
 * default 3, using the sample mean and the sample standard deviation
 * {@link getStandardDeviation} returns by default. A standard deviation of 0,
 * or too few values for that deviation, flags nothing. The z-score test needs
 * a fair number of values, because one extreme value also raises the standard
 * deviation. An empty array gives `[]`. A bare array of numbers is the same as
 * `{ array }`. The result is a new array of the original items, and the input
 * is not mutated.
 *
 * @throws {@link RangeError} When `threshold` is negative or not finite.
 * @example
 * findOutliers([1, 2, 3, 4, 5, 6, 7, 8, 9, 100]) // [100]
 * findOutliers({
 *     array: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 20],
 *     method: "z-score",
 * }) // [20]
 * findOutliers([]) // []
 * @see {@link getPercentile} Gives the quartiles the IQR fences use.
 * @see {@link getStandardDeviation} Gives the spread the z-score test uses.
 * @see {@link getMedian} Reads values the same way.
 */
export function findOutliers(array: readonly number[]): number[];
export function findOutliers<Item = number>(
    findOutliersArguments: FindOutliersArgumentsType<Item>,
): Item[];
export function findOutliers<Item>(
    input: readonly number[] | FindOutliersArgumentsType<Item>,
): Item[] {
    const source = readArrayArguments<FindOutliersArgumentsType<Item>>(input);
    const method = source.method ?? "iqr";
    const threshold = source.threshold ?? (method === "z-score" ? 3 : 1.5);
    if (!(threshold >= 0 && threshold < Infinity)) {
        throw numberError(
            {
                functionName: "findOutliers",
                name: "threshold",
                value: threshold,
            },
            "a finite number of at least 0",
        );
    }
    if (source.array.length === 0) return [];

    const numbers = readNumbers(source as NumberSourceType<Item>);
    const flags =
        method === "z-score"
            ? flagZScoreOutliers({ numbers, threshold })
            : flagIqrOutliers({ numbers, threshold });

    return source.array.filter((_, index) => flags[index] === true) as Item[];
}

/** Sample z-scores; a missing or zero deviation flags nothing. */
function flagZScoreOutliers({
    numbers,
    threshold,
}: {
    numbers: readonly number[];
    threshold: number;
}): boolean[] {
    const mean = getMean(numbers)!;
    const deviation = getStandardDeviation(numbers);
    if (!deviation) return numbers.map(() => false);

    return numbers.map(
        (value) => Math.abs(value - mean) / deviation > threshold,
    );
}

/** Tukey fences around the quartiles. */
function flagIqrOutliers({
    numbers,
    threshold,
}: {
    numbers: readonly number[];
    threshold: number;
}): boolean[] {
    const { lower, upper, interquartileRange } = getQuartiles(numbers)!;
    const lowerFence = lower - threshold * interquartileRange;
    const upperFence = upper + threshold * interquartileRange;

    return numbers.map((value) => value < lowerFence || value > upperFence);
}
