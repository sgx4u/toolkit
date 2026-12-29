import type { GetCorrelationArgumentsType } from "./get-correlation.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readPairedMoments } from "../utils/paired-moments.util.js";
import type { PairedMomentsType } from "../utils/paired-moments.util.js";

/**
 * Returns the Pearson or Spearman correlation of two values per item.
 *
 * The result is between `-1` and `1`. The default method is `"pearson"`.
 * `"spearman"` is Pearson on the ranks of each value, with tied values given
 * their average rank. Fewer than two items, or no spread in either value (or
 * in either rank, for Spearman), has no correlation and gives `undefined`, as
 * `getVariance` gives when there is no answer. The sums use a running mean, so
 * values that share a large offset stay accurate. The input is not mutated.
 *
 * @example
 * getCorrelation({
 *     array: [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 6 }],
 *     x: "x",
 *     y: "y",
 * }) // 1
 * getCorrelation({
 *     array: [{ x: 1, y: 5 }, { x: 2, y: 6 }, { x: 3, y: 7 }, { x: 4, y: 8 }, { x: 5, y: 7 }],
 *     x: "x",
 *     y: "y",
 *     method: "spearman",
 * }) // 0.8207826816681233
 * getCorrelation({ array: [{ x: 1, y: 1 }], x: "x", y: "y" }) // undefined
 * @see {@link getLinearRegression} Fits the least-squares line of the same two values.
 * @see {@link getVariance} Measures the spread of one value.
 */
export function getCorrelation<Item>({
    array,
    x,
    y,
    method = "pearson",
}: GetCorrelationArgumentsType<Item>): number | undefined {
    if (method === "spearman") {
        const ranksX = averageRanks(array.map(resolveIteratee(x)));
        const ranksY = averageRanks(array.map(resolveIteratee(y)));

        return correlate(
            readPairedMoments({
                array: ranksX,
                x: (rank) => rank,
                y: (_rank, index) => ranksY[index]!,
            }),
        );
    }

    return correlate(readPairedMoments({ array, x, y }));
}

/** Average ranks of `values`, starting at 1, with ties sharing their mean rank. */
function averageRanks(values: readonly number[]): number[] {
    const order = values
        .map((_value, index) => index)
        .sort(
            (left, right) =>
                (values[left] as number) - (values[right] as number),
        );
    const ranks = Array.from({ length: values.length }, () => 0);
    let start = 0;
    while (start < order.length) {
        let end = start + 1;
        while (
            end < order.length &&
            values[order[start] as number] === values[order[end] as number]
        ) {
            end += 1;
        }

        const rank = (start + 1 + end) / 2;
        for (let index = start; index < end; index += 1) {
            ranks[order[index] as number] = rank;
        }

        start = end;
    }

    return ranks;
}

/** Pearson correlation of paired moments, or `undefined` when there is no spread. */
function correlate({
    sumSquaredX,
    sumSquaredY,
    sumProducts,
}: PairedMomentsType): number | undefined {
    if (sumSquaredX === 0 || sumSquaredY === 0) return undefined;

    // Rounding can put a straight line just outside -1 through 1.
    const correlation = sumProducts / Math.sqrt(sumSquaredX * sumSquaredY);

    return Math.min(Math.max(correlation, -1), 1);
}
