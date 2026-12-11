import type { GetVarianceArgumentsType } from "./get-variance.type.js";
import { typeError } from "../utils/errors.util.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { meanOf, readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the variance of the numbers in the array.
 *
 * The default is the sample variance, as in `@sgx4u/number`: the sum of the
 * squared distances from the mean, divided by `n - 1`. Fewer than two items
 * then return `undefined`. `sample: false` gives the population variance,
 * divided by `n`, so one item returns `0`.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`.
 *
 * @returns The variance, or `undefined` when it cannot be computed.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `sample` is not a boolean, or when an item or `by` result is not a finite number.
 * @example
 * getVariance({ array: [1, 2, 3] }) // 1
 */
export function getVariance<Item>(
    getVarianceArguments: GetVarianceArgumentsType<Item>,
): number | undefined;
export function getVariance(input: unknown): number | undefined;
export function getVariance(input: unknown): number | undefined {
    const getVarianceArguments =
        readArgumentRecord<GetVarianceArgumentsType<unknown>>(input);
    if (getVarianceArguments === undefined) return undefined;

    const array = readArray(getVarianceArguments.array);
    if (array === undefined) return undefined;
    if (getVarianceArguments.by !== undefined) {
        assertIteratee({
            functionName: "getVariance",
            name: "by",
            value: getVarianceArguments.by,
        });
    }

    if (
        getVarianceArguments.sample !== undefined &&
        typeof getVarianceArguments.sample !== "boolean"
    ) {
        throw typeError({
            functionName: "getVariance",
            name: "sample",
            requirement: "a boolean",
            received: getVarianceArguments.sample,
        });
    }

    const sample = getVarianceArguments.sample !== false;
    const values = readFiniteNumbers({
        functionName: "getVariance",
        array,
        by: getVarianceArguments.by,
    }).map((entry) => entry.value);
    return varianceOf({ values, sample });
}

/**
 * @param values - Finite numbers.
 * @param sample - When true, divide by `n - 1`.
 * @returns The variance, or `undefined` when the divisor is not available.
 */
function varianceOf({
    values,
    sample,
}: {
    values: readonly number[];
    sample: boolean;
}): number | undefined {
    const count = values.length;
    if (count === 0) return undefined;
    if (sample && count < 2) return undefined;

    const mean = meanOf(values);
    let squareTotal = 0;
    for (const value of values) {
        const distance = value - mean;
        squareTotal += distance * distance;
    }

    const divisor = sample ? count - 1 : count;
    return squareTotal / divisor;
}
