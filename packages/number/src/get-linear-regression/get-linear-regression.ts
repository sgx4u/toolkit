import type {
    GetLinearRegressionArgumentsType,
    LinearRegressionType,
} from "./get-linear-regression.type.js";
import { readPairedMoments } from "../utils/paired-moments.util.js";

/**
 * Returns the least-squares line of `y` on `x`.
 *
 * Fewer than two items, or no spread in `x`, has no line and gives
 * `undefined`, as `getCorrelation` gives when there is no answer. When `y`
 * has no spread and `x` does, the line is horizontal, it fits exactly, and
 * `rSquared` is `1`. The sums use a running mean, so values that share a
 * large offset stay accurate. The input is not mutated.
 *
 * @returns `{ slope, intercept, rSquared }`, or `undefined` when there is no line.
 * @example
 * getLinearRegression({
 *     array: [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 6 }],
 *     x: "x",
 *     y: "y",
 * }) // { slope: 2, intercept: 0, rSquared: 1 }
 * getLinearRegression({ array: [{ x: 1, y: 1 }], x: "x", y: "y" }) // undefined
 * @see {@link getCorrelation} Measures how closely the two values move together.
 * @see {@link getVariance} Measures the spread of one value.
 */
export function getLinearRegression<Item>({
    array,
    x,
    y,
}: GetLinearRegressionArgumentsType<Item>): LinearRegressionType | undefined {
    const { meanX, meanY, sumSquaredX, sumSquaredY, sumProducts } =
        readPairedMoments({ array, x, y });
    if (sumSquaredX === 0) return undefined;

    const slope = sumProducts / sumSquaredX;
    const intercept = meanY - slope * meanX;
    // Rounding can put a straight line just above 1.
    const rSquared =
        sumSquaredY === 0
            ? 1
            : Math.min(
                  (sumProducts * sumProducts) / (sumSquaredX * sumSquaredY),
                  1,
              );

    return { slope, intercept, rSquared };
}
