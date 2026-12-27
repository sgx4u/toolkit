import type { GetPercentileRankArgumentsType } from "./get-percentile-rank.type.js";
import { readNumbers } from "../utils/numbers.util.js";

/**
 * Returns the percentile, from 0 through 100, at which a number stands in an array.
 *
 * It is the inverse of {@link getPercentile} with its `"linear"` method. A
 * number between two numbers of the array is interpolated between their ranks.
 * A number that is in the array more than once takes the middle of its ranks.
 * A number below every number gives `0` and one above every number gives `100`.
 * A number equal to every number of the array, such as the only one, gives
 * `50`. An empty array gives `undefined`, and a `value` of `NaN` gives `NaN`.
 * The input is not mutated.
 *
 * @example
 * getPercentileRank({ array: [10, 20, 30, 40, 50], value: 40 }) // 75
 * getPercentileRank({ array: [10, 20, 30, 40, 50], value: 45 }) // 87.5
 * getPercentileRank({ array: [1, 2, 2, 3], value: 2 }) // 50
 * @see {@link getPercentile} Returns the number at a percentile.
 * @see {@link getZScore} Places a number by its distance from the mean.
 */
export function getPercentileRank<Item>(
    getPercentileRankArguments: GetPercentileRankArgumentsType<Item>,
): number | undefined {
    const { array, value } = getPercentileRankArguments;
    if (array.length === 0) return undefined;
    if (Number.isNaN(value)) return Number.NaN;

    // One pass finds the place of `value`, so nothing needs sorting.
    let below = 0;
    let equal = 0;
    let lower = -Infinity;
    let upper = Infinity;
    for (const number of readNumbers<Item>(getPercentileRankArguments)) {
        if (number < value) {
            below += 1;
            lower = Math.max(lower, number);
        } else if (number === value) {
            equal += 1;
        } else {
            upper = Math.min(upper, number);
        }
    }

    if (equal === array.length) return 50;
    if (equal === 0 && below === 0) return 0;
    if (below === array.length) return 100;

    const rank =
        equal > 0
            ? below + (equal - 1) / 2
            : below - 1 + (value - lower) / (upper - lower);

    return (rank * 100) / (array.length - 1);
}
