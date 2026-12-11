import type { GetVarianceArgumentsType } from "./get-variance.type.js";
import { readVariance } from "../utils/variance.util.js";

/**
 * Returns the variance of the numbers in the array.
 *
 * The default is the sample variance, as in `@sgx4u/number`: the sum of the
 * squared distances from the mean, divided by `n - 1`. Fewer than two items
 * then return `undefined`. `sample: false` gives the population variance,
 * divided by `n`, so one item returns `0`. The rounding error of the mean
 * is corrected, so values that share a large offset, such as ids near
 * 1e13, stay accurate, and equal values return exactly `0`.
 *
 * A variance past `Number.MAX_VALUE`, such as for `[1e200, -1e200]`, is
 * `Infinity`, not an error.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` or `sample` throws `TypeError` before the array is checked.
 *
 * @returns The variance, or `undefined` when it cannot be computed.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `sample` is not a boolean, or when an item or `by` result is not a finite number.
 * @example
 * getVariance({ array: [1, 2, 3] }) // 1
 */
export function getVariance<Item>(array: readonly Item[]): number | undefined;
export function getVariance<Item>(
    getVarianceArguments: GetVarianceArgumentsType<Item>,
): number | undefined;
export function getVariance(input: unknown): number | undefined;
export function getVariance(input: unknown): number | undefined {
    return readVariance({ functionName: "getVariance", input });
}
