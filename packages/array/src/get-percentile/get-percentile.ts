import type { GetPercentileArgumentsType } from "./get-percentile.type.js";
import { numberError } from "../utils/number.util.js";
import { readNumbers } from "../utils/numbers.util.js";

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

    const sorted = readNumbers(getPercentileArguments).sort(
        (left, right) => left - right,
    );
    const rank = (percentile * (sorted.length - 1)) / 100;
    if (method === "nearest") return sorted[Math.round(rank)] as number;

    const lowerIndex = Math.floor(rank);
    const upperIndex = Math.ceil(rank);
    const lower = sorted[lowerIndex] as number;
    if (lowerIndex === upperIndex) return lower;

    const upper = sorted[upperIndex] as number;

    return lower + (upper - lower) * (rank - lowerIndex);
}
