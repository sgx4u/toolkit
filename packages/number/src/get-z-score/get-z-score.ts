import type { GetZScoreArgumentsType } from "./get-z-score.type.js";
import { getMean } from "../get-mean/get-mean.js";
import { getStandardDeviation } from "../get-standard-deviation/get-standard-deviation.js";

/**
 * Returns how many standard deviations a number lies from the mean of an array.
 *
 * A positive score is above the mean and a negative one below. An array with no
 * standard deviation, or with a deviation of `0`, gives `undefined`. The input
 * is not mutated.
 *
 * @example
 * getZScore({ array: [1, 2, 3], value: 4 }) // 2
 * getZScore({ array: [5, 5, 5], value: 5 }) // undefined
 * @see {@link getStandardDeviation} Is the unit of the score.
 * @see {@link normalizeValues} Scores every number of an array.
 * @see {@link getPercentileRank} Places a number by its rank.
 */
export function getZScore<Item>(
    getZScoreArguments: GetZScoreArgumentsType<Item>,
): number | undefined {
    const mean = getMean<Item>(getZScoreArguments);
    const deviation = getStandardDeviation<Item>(getZScoreArguments);
    if (mean === undefined || !deviation) return undefined;

    return (getZScoreArguments.value - mean) / deviation;
}
