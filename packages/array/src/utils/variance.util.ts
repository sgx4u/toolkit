import type { IterateeType } from "../types/iteratee.type.js";
import { readArray, readArrayArguments } from "./argument-record.util.js";
import { typeError } from "./errors.util.js";
import { assertIteratee } from "./iteratee.util.js";
import { meanOf, readFiniteNumbers } from "./numbers.util.js";

/**
 * Reads the arguments of a variance call and computes it. Shared so that
 * `getStandardDeviation` validates the same way and names itself in errors.
 *
 * @param input - A bare array, or `{ array, by?, sample? }`.
 * @returns The variance, or `undefined` when the input is unusable or too short.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `sample` is not a boolean, or when an item or `by` result is not a finite number.
 */
export function readVariance({
    functionName,
    input,
}: {
    functionName: string;
    input: unknown;
}): number | undefined {
    const varianceArguments = readArrayArguments<{
        array: readonly unknown[];
        by?: unknown;
        sample?: unknown;
    }>(input);
    if (varianceArguments === undefined) return undefined;

    const array = readArray(varianceArguments.array);
    if (array === undefined) return undefined;
    if (varianceArguments.by !== undefined) {
        assertIteratee({
            functionName,
            name: "by",
            value: varianceArguments.by,
        });
    }

    if (
        varianceArguments.sample !== undefined &&
        typeof varianceArguments.sample !== "boolean"
    ) {
        throw typeError({
            functionName,
            name: "sample",
            requirement: "a boolean",
            received: varianceArguments.sample,
        });
    }

    const sample = varianceArguments.sample !== false;
    const values = readFiniteNumbers({
        functionName,
        array,
        by: varianceArguments.by as IterateeType<unknown, number> | undefined,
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
