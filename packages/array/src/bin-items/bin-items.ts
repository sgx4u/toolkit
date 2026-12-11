import type { BinItemsArgumentsType } from "./bin-items.type.js";
import type { HistogramBinType } from "../types/aggregate.type.js";
import { rangeError, typeError } from "../utils/errors.util.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import { assertPositiveInteger } from "../utils/number.util.js";
import type { NumericSampleType } from "../utils/numbers.util.js";
import { readFiniteNumbers } from "../utils/numbers.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Builds a numeric histogram.
 *
 * Provide exactly one of `binCount` and `binWidth`. `start` defaults to the
 * minimum value and `end` defaults to the maximum. Every bin except the last
 * is half-open: `start <= value < end`. The last bin is closed on the right.
 * Values outside `[start, end]` are excluded.
 *
 * When the span is 0 and `binCount` is set, the width is 1, so every value
 * falls in the first bin and the extra bins follow. When `binWidth` is set,
 * the number of bins is 1 when the span is 0 and otherwise
 * `Math.ceil(span / binWidth)`, except that a ratio within a rounding
 * error of a whole number counts as that number. Each bin ends exactly
 * where the next one starts.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`.
 *
 * @returns The bins, or `undefined` when there is nothing to bin.
 * @throws {@link TypeError} When `by` is set and is not an iteratee, when an item or `by` result is not a finite number, or when `binCount`, `binWidth`, `start`, or `end` is not a number.
 * @throws {@link RangeError} When both or neither of `binCount` and `binWidth` are set, when either is not positive and finite, when `start` or `end` is not finite, when `end` is less than `start`, or when the computed bin count is not a safe integer.
 */
export function binItems<Item>(
    binItemsArguments: BinItemsArgumentsType<Item>,
): HistogramBinType<Item>[] | undefined;
export function binItems(
    input: unknown,
): HistogramBinType<unknown>[] | undefined;
export function binItems(
    input: unknown,
): HistogramBinType<unknown>[] | undefined {
    const binItemsArguments =
        readArgumentRecord<BinItemsArgumentsType<unknown>>(input);
    if (binItemsArguments === undefined) return undefined;

    const array = readArray(binItemsArguments.array);
    if (array === undefined) return undefined;

    const binCount = readOptionalBinCount(binItemsArguments.binCount);
    const binWidth = readOptionalBinWidth(binItemsArguments.binWidth);
    if (binCount !== undefined && binWidth !== undefined) {
        throw new RangeError(
            'binItems: expected only one of "binCount" and "binWidth" to be set, but received both.',
        );
    }

    if (binCount === undefined && binWidth === undefined) {
        throw new RangeError(
            'binItems: expected "binCount" or "binWidth" to be set, but received neither.',
        );
    }

    const start = readOptionalBound({
        name: "start",
        value: binItemsArguments.start,
    });
    const end = readOptionalBound({
        name: "end",
        value: binItemsArguments.end,
    });
    if (start !== undefined && end !== undefined && end < start) {
        throw rangeError({
            functionName: "binItems",
            name: "end",
            requirement: "greater than or equal to `start`",
            received: end,
        });
    }

    if (binItemsArguments.by !== undefined) {
        assertIteratee({
            functionName: "binItems",
            name: "by",
            value: binItemsArguments.by,
        });
    }

    if (array.length === 0) return undefined;

    const samples = readFiniteNumbers({
        functionName: "binItems",
        array,
        by: binItemsArguments.by,
    });
    const first = samples[0] as NumericSampleType<unknown>;
    let dataMin = first.value;
    let dataMax = first.value;
    for (const sample of samples) {
        if (sample.value < dataMin) {
            dataMin = sample.value;
        }

        if (sample.value > dataMax) {
            dataMax = sample.value;
        }
    }

    const rangeStart = start ?? dataMin;
    const rangeEnd = end ?? dataMax;
    if (rangeEnd < rangeStart) {
        throw rangeError({
            functionName: "binItems",
            name: "end",
            requirement: "greater than or equal to `start`",
            received: rangeEnd,
        });
    }

    return buildBins({
        samples,
        start: rangeStart,
        end: rangeEnd,
        requestedCount: binCount,
        requestedWidth: binWidth,
    });
}

/**
 * @param value - The caller's `binCount`, when present.
 * @returns A positive integer, or `undefined` when it was omitted.
 */
function readOptionalBinCount(value: unknown): number | undefined {
    if (value === undefined) return undefined;

    return assertPositiveInteger({
        functionName: "binItems",
        name: "binCount",
        value,
    });
}

/**
 * @param value - The caller's `binWidth`, when present.
 * @returns A positive finite number, or `undefined` when it was omitted.
 */
function readOptionalBinWidth(value: unknown): number | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== "number") {
        throw typeError({
            functionName: "binItems",
            name: "binWidth",
            requirement: "a positive finite number",
            received: value,
        });
    }

    if (!Number.isFinite(value) || value <= 0) {
        throw rangeError({
            functionName: "binItems",
            name: "binWidth",
            requirement: "a positive finite number",
            received: value,
        });
    }

    return value;
}

/**
 * @param value - The caller's bound, when present.
 * @returns A finite number, or `undefined` when it was omitted.
 */
function readOptionalBound({
    name,
    value,
}: {
    name: string;
    value: unknown;
}): number | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== "number") {
        throw typeError({
            functionName: "binItems",
            name,
            requirement: "a finite number",
            received: value,
        });
    }

    if (!Number.isFinite(value)) {
        throw rangeError({
            functionName: "binItems",
            name,
            requirement: "a finite number",
            received: value,
        });
    }

    return value;
}

/**
 * @param samples - Finite numbers and the items they came from.
 * @param requestedCount - `binCount` when the caller set it.
 * @param requestedWidth - `binWidth` when the caller set it.
 * @returns One bin per slot, including empty bins.
 */
function buildBins({
    samples,
    start,
    end,
    requestedCount,
    requestedWidth,
}: {
    samples: readonly NumericSampleType<unknown>[];
    start: number;
    end: number;
    requestedCount: number | undefined;
    requestedWidth: number | undefined;
}): HistogramBinType<unknown>[] {
    const span = end - start;
    const planned = planBins({
        start,
        end,
        span,
        requestedCount,
        requestedWidth,
    });
    for (const sample of samples) {
        const index = indexForValue({
            value: sample.value,
            start,
            end,
            width: planned.width,
            binCount: planned.bins.length,
            bins: planned.bins,
        });
        if (index === undefined) {
            continue;
        }

        const bin = planned.bins[index] as HistogramBinType<unknown>;
        bin.items.push(sample.item);
        bin.count += 1;
    }

    return planned.bins;
}

/**
 * @param requestedCount - `binCount` when set.
 * @param requestedWidth - `binWidth` when set.
 * @returns The empty bins and the width used to place values.
 */
function planBins({
    start,
    end,
    span,
    requestedCount,
    requestedWidth,
}: {
    start: number;
    end: number;
    span: number;
    requestedCount: number | undefined;
    requestedWidth: number | undefined;
}): { bins: HistogramBinType<unknown>[]; width: number } {
    let binCount: number;
    let width: number;
    let extendLast: boolean;
    if (requestedWidth !== undefined) {
        width = requestedWidth;
        // A ratio a rounding error over a whole number, such as
        // 0.30000000000000004 / 0.1, counts as that number.
        binCount =
            span === 0 ? 1 : Math.ceil((span / requestedWidth) * (1 - 1e-9));
        extendLast = span !== 0;
    } else {
        binCount = requestedCount as number;
        if (span === 0) {
            width = 1;
            extendLast = true;
        } else {
            // Two bounds near the largest number give a span of Infinity;
            // dividing each bound first keeps the width finite.
            width = Number.isFinite(span)
                ? span / binCount
                : end / binCount - start / binCount;
            extendLast = false;
        }
    }

    if (!Number.isSafeInteger(binCount) || binCount < 1) {
        throw rangeError({
            functionName: "binItems",
            name: "binCount",
            requirement: "a safe integer number of bins",
            received: binCount,
        });
    }

    // Each bin ends where the next one starts, so the edges have no gap
    // even when `start + index * width` rounds. The last bin reaches at
    // least `end`, so the largest value is inside its edges.
    const bins: HistogramBinType<unknown>[] = [];
    let binStart = start;
    for (let index = 1; index <= binCount; index += 1) {
        let binEnd = start + index * width;
        if (index === binCount && !(extendLast && binEnd > end)) binEnd = end;

        bins.push({ start: binStart, end: binEnd, count: 0, items: [] });
        binStart = binEnd;
    }

    return { bins, width };
}

/**
 * @returns The bin index, or `undefined` when `value` is outside the range.
 */
function indexForValue({
    value,
    start,
    end,
    width,
    binCount,
    bins,
}: {
    value: number;
    start: number;
    end: number;
    width: number;
    binCount: number;
    bins: readonly HistogramBinType<unknown>[];
}): number | undefined {
    if (value < start || value > end) return undefined;

    // Near the largest number, `value - start` or the width can overflow;
    // halving every term first keeps the ratio finite.
    const offset = (value - start) / width;
    const ratio = Number.isFinite(offset)
        ? offset
        : (value / 2 - start / 2) /
          (end / (2 * binCount) - start / (2 * binCount));
    const index = Math.min(Math.floor(ratio), binCount - 1);

    // The division can round one bin across an edge, so settle on the
    // stored edges. The first bin starts at `start`, so a step down never
    // leaves the range.
    const bin = bins[index] as HistogramBinType<unknown>;
    if (value < bin.start) return index - 1;
    if (value >= bin.end && index < binCount - 1) return index + 1;

    return index;
}
