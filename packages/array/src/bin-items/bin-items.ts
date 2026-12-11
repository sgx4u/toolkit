import type { BinItemsArgumentsType } from "./bin-items.type.js";
import type { HistogramBinType } from "../types/aggregate.type.js";
import { rangeError, typeError } from "../utils/errors.util.js";
import { assertIteratee } from "../utils/iteratee.util.js";
import {
    assertFiniteNumber,
    assertPositiveInteger,
} from "../utils/number.util.js";
import type { NumericSampleType } from "../utils/numbers.util.js";
import { readFiniteNumbers } from "../utils/numbers.util.js";
import {
    assertNotBareArray,
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { maximumResultCount } from "../utils/result-limit.util.js";

/**
 * Builds a numeric histogram.
 *
 * Provide exactly one of `binCount` and `binWidth`. `start` defaults to the
 * minimum value and `end` defaults to the maximum. Every bin except the last
 * is half-open: `start <= value < end`. The last bin is closed on the right.
 * Values outside `[start, end]` are excluded.
 *
 * When the span is 0 and `binCount` is set, the width is 1, so every value
 * below about 2^53 in size falls in the first bin and the extra bins follow.
 * From about 2^53, adding 1 rounds, so the first bins can have zero width
 * and the values can fall in a later bin. With a span above 0, `binCount` also
 * gives zero-width bins when `span / binCount` is smaller than the gap
 * between neighbouring numbers, as for `[1, 1 + 2 ** -52]` in 4 bins. A
 * value goes in the last bin whose edges hold it. When `binWidth` is set,
 * the number of bins is 1 when the span is 0 and otherwise
 * `Math.ceil(span / binWidth)`, except that a ratio within a rounding
 * error of a whole number counts as that number. Each bin ends exactly
 * where the next one starts.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`, but a bare array
 * throws, because `binCount` or `binWidth` is always needed.
 *
 * An invalid `binCount`, `binWidth`, `start`, `end`, or `by` throws before the
 * array is checked.
 *
 * @returns The bins, or `undefined` when there is nothing to bin.
 * @throws {@link TypeError} When the argument is a bare array, when `by` is set and is not an iteratee, when an item or `by` result is not a finite number, or when `binCount`, `binWidth`, `start`, or `end` is not a number.
 * @throws {@link RangeError} When both or neither of `binCount` and `binWidth` are set, when `binCount` is not a positive integer or `binWidth` is not positive and finite, when `start` or `end` is not finite, when `end` is less than `start`, or when the computed bin count is not an integer from 1 through 1,000,000.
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
    assertNotBareArray({
        functionName: "binItems",
        input,
        fieldName: "binCount",
    });
    const binItemsArguments =
        readArgumentRecord<BinItemsArgumentsType<unknown>>(input);
    if (binItemsArguments === undefined) return undefined;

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

    const start = readOptionalBound("start", binItemsArguments.start);
    const end = readOptionalBound("end", binItemsArguments.end);
    if (start !== undefined && end !== undefined && end < start) {
        throw endBeforeStart(end);
    }

    if (binItemsArguments.by !== undefined) {
        assertIteratee({
            functionName: "binItems",
            name: "by",
            value: binItemsArguments.by,
        });
    }

    const array = readArray(binItemsArguments.array);
    if (!array?.length) return undefined;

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
        throw endBeforeStart(rangeEnd);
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
 * @param received - The `end` that is less than `start`.
 */
function endBeforeStart(received: number): RangeError {
    return rangeError({
        functionName: "binItems",
        name: "end",
        requirement: "greater than or equal to `start`",
        received,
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
 * @param name - `"start"` or `"end"`.
 * @param value - The caller's bound, when present.
 * @returns A finite number, or `undefined` when it was omitted.
 */
function readOptionalBound(name: string, value: unknown): number | undefined {
    if (value === undefined) return undefined;

    return assertFiniteNumber({ functionName: "binItems", name, value });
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
    const bins = planBins({
        start,
        end,
        span,
        requestedCount,
        requestedWidth,
    });
    for (const sample of samples) {
        if (sample.value < start || sample.value > end) continue;

        const bin = bins[
            indexForValue(sample.value, bins)
        ] as HistogramBinType<unknown>;
        bin.items.push(sample.item);
        bin.count += 1;
    }

    return bins;
}

/**
 * @param requestedCount - `binCount` when set.
 * @param requestedWidth - `binWidth` when set.
 * @returns The empty bins.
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
}): HistogramBinType<unknown>[] {
    let binCount: number;
    let width: number;
    let extendLast: boolean;
    if (requestedWidth !== undefined) {
        width = requestedWidth;
        // A ratio within rounding error of a whole number, such as
        // 0.30000000000000004 / 0.1, counts as that number, by the same test
        // createRange uses. The distance to the nearest count is compared
        // with the tolerance directly; subtracting the tolerance from the
        // ratio would round and could miss it. Two bounds near the largest
        // number give a span of Infinity, so each is divided first. A count
        // that is still not finite fails the check below.
        const ratio = Number.isFinite(span)
            ? span / requestedWidth
            : end / requestedWidth - start / requestedWidth;
        const nearestCount = Math.round(ratio);
        binCount =
            span === 0
                ? 1
                : Math.max(
                      1,
                      Math.abs(ratio - nearestCount) <=
                          2 *
                              Number.EPSILON *
                              (Math.abs(start / requestedWidth) +
                                  Math.abs(end / requestedWidth) +
                                  ratio)
                          ? nearestCount
                          : Math.ceil(ratio),
                  );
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

    if (
        !Number.isInteger(binCount) ||
        binCount < 1 ||
        binCount > maximumResultCount
    ) {
        throw rangeError({
            functionName: "binItems",
            name: requestedWidth === undefined ? "binCount" : "binWidth",
            requirement: `a value that gives from 1 through ${maximumResultCount} bins`,
            received: requestedWidth ?? binCount,
        });
    }

    // Each bin ends where the next one starts, so the edges have no gap
    // even when `start + index * width` rounds. The last bin reaches at
    // least `end`, so the largest value is inside its edges.
    const bins: HistogramBinType<unknown>[] = [];
    let binStart = start;
    for (let index = 1; index <= binCount; index += 1) {
        let binEnd = start + index * width;
        // Near the largest number `index * width` overflows; an inner edge
        // is still finite at half scale, and the last edge stops at `end`.
        if (!Number.isFinite(binEnd)) {
            binEnd =
                index === binCount
                    ? end
                    : (start / 2 + index * (width / 2)) * 2;
        }
        if (index === binCount && !(extendLast && binEnd > end)) binEnd = end;

        bins.push({ start: binStart, end: binEnd, count: 0, items: [] });
        binStart = binEnd;
    }

    return bins;
}

/**
 * Finds the bin by its stored edges, so a value is placed exactly by the
 * edges the caller sees. Dividing by the width instead can round a value
 * across an edge, overflows near the largest number, and fails when the
 * width of a tiny span rounds to 0.
 *
 * @param value - A value inside the first bin's start and the last bin's end.
 * @returns The index of the last bin that starts at or before `value`.
 */
function indexForValue(
    value: number,
    bins: readonly HistogramBinType<unknown>[],
): number {
    let low = 0;
    let high = bins.length - 1;
    while (low < high) {
        // At most 1,000,000 bins, so the shift cannot overflow.
        const middle = (low + high + 1) >> 1;
        if ((bins[middle] as HistogramBinType<unknown>).start <= value) {
            low = middle;
        } else {
            high = middle - 1;
        }
    }

    return low;
}
