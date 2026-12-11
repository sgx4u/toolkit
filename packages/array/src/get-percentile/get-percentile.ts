import type {
    GetPercentileArgumentsType,
    PercentileMethodType,
} from "./get-percentile.type.js";
import { assertChoice, rangeError } from "../utils/errors.util.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { assertFiniteNumber } from "../utils/number.util.js";
import { readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/** Methods `getPercentile` accepts. */
const percentileMethods = ["linear", "nearest"] as const;

/**
 * Returns a percentile of the numbers in the array.
 *
 * The numbers are sorted on a copy. The rank is
 * `(percentile * (length - 1)) / 100`. `"linear"` interpolates between the
 * floor and ceiling. `"nearest"` uses `Math.round`. One item returns that
 * number for every percentile.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`.
 *
 * An invalid `percentile`, `method`, or `by` throws before the array is
 * checked.
 *
 * @returns The percentile, or `undefined` when there is nothing to rank.
 * @throws {@link TypeError} When `percentile` is not a number, when `by` is set and is not an iteratee, or when an item or `by` result is not a finite number.
 * @throws {@link RangeError} When `percentile` is not finite or is outside 0 through 100, or when `method` is not `"linear"` or `"nearest"`.
 */
export function getPercentile<Item>(
    getPercentileArguments: GetPercentileArgumentsType<Item>,
): number | undefined;
export function getPercentile(input: unknown): number | undefined;
export function getPercentile(input: unknown): number | undefined {
    const getPercentileArguments =
        readArgumentRecord<GetPercentileArgumentsType<unknown>>(input);
    if (getPercentileArguments === undefined) return undefined;

    const percentile = assertFiniteNumber({
        functionName: "getPercentile",
        name: "percentile",
        value: getPercentileArguments.percentile,
    });
    if (percentile < 0 || percentile > 100) {
        throw rangeError({
            functionName: "getPercentile",
            name: "percentile",
            requirement: "a finite number from 0 through 100",
            received: percentile,
        });
    }

    assertChoice({
        functionName: "getPercentile",
        name: "method",
        value: getPercentileArguments.method,
        choices: percentileMethods,
    });
    if (getPercentileArguments.by !== undefined) {
        assertIteratee({
            functionName: "getPercentile",
            name: "by",
            value: getPercentileArguments.by,
        });
    }

    const array = readArray(getPercentileArguments.array);
    if (array === undefined) return undefined;

    const samples = readFiniteNumbers({
        functionName: "getPercentile",
        array,
        by: getPercentileArguments.by,
    });
    if (samples.length === 0) return undefined;

    const sorted = samples
        .map((sample) => sample.value)
        .sort((left, right) => left - right);
    const method: PercentileMethodType =
        getPercentileArguments.method ?? "linear";
    return percentileAt({ sorted, percentile, method });
}

/**
 * @param sorted - Numbers in ascending order. At least one.
 * @param percentile - A finite number from 0 through 100.
 */
function percentileAt({
    sorted,
    percentile,
    method,
}: {
    sorted: readonly number[];
    percentile: number;
    method: PercentileMethodType;
}): number {
    const rank = (percentile * (sorted.length - 1)) / 100;
    if (method === "nearest") return sorted[Math.round(rank)] as number;

    const lowerIndex = Math.floor(rank);
    const upperIndex = Math.ceil(rank);
    const lower = sorted[lowerIndex] as number;
    const upper = sorted[upperIndex] as number;
    if (lowerIndex === upperIndex) return lower;

    const fraction = rank - lowerIndex;
    // A step from `lower` gives equal neighbours back exactly and stays
    // between them. When the gap overflows, weight each value instead.
    const gap = upper - lower;
    if (!Number.isFinite(gap)) return lower * (1 - fraction) + upper * fraction;

    return lower + gap * fraction;
}
