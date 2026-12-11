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
 * @param root - When true, return the standard deviation instead.
 * @returns The variance, or `undefined` when the input is unusable or too short.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when `sample` is not a boolean, or when an item or `by` result is not a finite number.
 */
export function readVariance({
    functionName,
    input,
    root = false,
}: {
    functionName: string;
    input: unknown;
    root?: boolean;
}): number | undefined {
    const varianceArguments = readArrayArguments<{
        array: readonly unknown[];
        by?: unknown;
        sample?: unknown;
    }>(input);
    if (varianceArguments === undefined) return undefined;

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

    const array = readArray(varianceArguments.array);
    if (array === undefined) return undefined;

    const sample = varianceArguments.sample !== false;
    const values = readFiniteNumbers({
        functionName,
        array,
        by: varianceArguments.by as IterateeType<unknown, number> | undefined,
    }).map((entry) => entry.value);
    return varianceOf({ values, sample, root });
}

/**
 * The rounded mean leaves the distances a small total, `drift`, instead of
 * 0. Subtracting `drift * drift / count` removes that error (the corrected
 * two-pass formula). Without it, values that share a large offset, such as
 * ids near 1e13, give a variance that is far off.
 *
 * The square of a distance above about 1.3e154 overflows, and below about
 * 1e-154 it loses precision, even when the standard deviation is an
 * ordinary number.
 * Then every distance is divided by the largest before squaring, and the
 * scale comes back after the square root. Halving first keeps the distance
 * between two values near the largest number finite. Ordinary inputs take
 * the plain sum.
 *
 * @param values - Finite numbers.
 * @param sample - When true, divide by `n - 1`.
 * @param root - When true, return the square root of the variance.
 * @returns The variance or its root, or `undefined` when the divisor is not available.
 */
function varianceOf({
    values,
    sample,
    root,
}: {
    values: readonly number[];
    sample: boolean;
    root: boolean;
}): number | undefined {
    const count = values.length;
    if (count === 0) return undefined;
    if (sample && count < 2) return undefined;

    const mean = meanOf(values);
    const divisor = sample ? count - 1 : count;
    let squareTotal = 0;
    let drift = 0;
    let largest = 0;
    for (const value of values) {
        const distance = value - mean;
        squareTotal += distance * distance;
        drift += distance;
        largest = Math.max(largest, Math.abs(distance));
    }

    if (
        Number.isFinite(squareTotal) &&
        (largest === 0 || largest > 2 ** -500)
    ) {
        const variance =
            Math.max(0, squareTotal - (drift * drift) / count) / divisor;
        return root ? Math.sqrt(variance) : variance;
    }

    const half = Number.isFinite(largest) ? 1 : 0.5;
    largest = 0;
    for (const value of values) {
        largest = Math.max(largest, Math.abs(value * half - mean * half));
    }

    let scaledTotal = 0;
    let scaledDrift = 0;
    for (const value of values) {
        const scaled = (value * half - mean * half) / largest;
        scaledTotal += scaled * scaled;
        scaledDrift += scaled;
    }

    const scaledVariance =
        Math.max(0, scaledTotal - (scaledDrift * scaledDrift) / count) /
        divisor;
    return root
        ? (Math.sqrt(scaledVariance) * largest) / half
        : (((scaledVariance * largest) / half) * largest) / half;
}
