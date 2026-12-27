import type { GetPercentileArgumentsType } from "./get-percentile.type.js";
import { numberError } from "../utils/number.util.js";
import {
    interpolatePercentile,
    readNumbers,
    sortNumbers,
} from "../utils/numbers.util.js";

/**
 * Returns a percentile of the numbers in an array.
 *
 * The numbers are sorted on a copy, and the rank is
 * `percentile * (count - 1) / 100`, so `0` gives the smallest number and `100`
 * the largest. A one-item array gives that item for every percentile. An empty
 * array has no percentile and gives `undefined`. The input is not mutated.
 *
 * @throws {@link RangeError} When `percentile` is below `0` or above `100`,
 * also for an empty array.
 * @example
 * getPercentile({ array: [1, 2, 3, 4], percentile: 50 }) // 2.5
 * getPercentile({ array: [1, 2, 3, 4], percentile: 50, method: "nearest" }) // 3
 * getPercentile({ array: [9], percentile: 10 }) // 9
 * @see {@link getMedian} Is the 50th percentile, with no options.
 * @see {@link findOutliers} Uses the 25th and 75th percentiles as Tukey fences.
 * @see {@link getPercentileRank} Returns the percentile of a number.
 */
export function getPercentile<Item>(
    getPercentileArguments: GetPercentileArgumentsType<Item>,
): number | undefined {
    const { array, percentile, method = "linear" } = getPercentileArguments;
    if (!(percentile >= 0 && percentile <= 100)) {
        throw numberError(
            {
                functionName: "getPercentile",
                name: "percentile",
                value: percentile,
            },
            "a number from 0 through 100",
        );
    }
    if (array.length === 0) return undefined;

    const sorted = sortNumbers(readNumbers<Item>(getPercentileArguments));
    if (method === "nearest") {
        return sorted[Math.round((percentile * (sorted.length - 1)) / 100)];
    }

    return interpolatePercentile(sorted, percentile);
}
