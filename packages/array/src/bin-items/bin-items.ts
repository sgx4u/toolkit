import type {
    BinItemsArgumentsType,
    HistogramBinType,
} from "./bin-items.type.js";
import { getDecimalScale, toScaled } from "../utils/decimal.util.js";
import { assertPositiveInteger, numberError } from "../utils/number.util.js";
import { readNumbers } from "../utils/numbers.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Builds a histogram of the numbers in an array.
 *
 * Set exactly one of `binCount` and `binWidth`. Every bin except the last holds
 * `start <= value < end`, and the last also holds a value equal to `end`. Each
 * value inside `[start, end]` is in exactly one bin. Each bin's `items` is a
 * new array in array order, and the input is not mutated.
 *
 * Edges are the decimals they were meant to be: a bin of width `0.1` ends at
 * `0.3`, not `0.30000000000000004`. They are computed from whole numbers at the
 * decimal scale of `start`, `end` and `binWidth`.
 *
 * With `binWidth`, the number of bins is `Math.ceil(span / binWidth)`, at least
 * 1, and the last bin can reach past `end` so that every bin has that width.
 * When all values are equal, `binWidth` gives one bin of that width, and
 * `binCount` gives bins of width 1 that hold the values in the first bin.
 *
 * @returns The bins, or `undefined` for an empty array.
 * @throws {@link RangeError} When `binCount` is not a positive integer, when `binWidth` is not a positive number, when the array is not empty and `end` is below `start` (or below the smallest value when `start` is left out), when `start` is above the largest value and `end` is left out, or when the bins would number more than 1,000,000. The last case throws before any bin is built.
 * @decision A value above `end` or below `start` falls in no bin.
 * @example
 * binItems({ array: [1, 2, 3, 4, 5], binCount: 2 })
 * // [{ start: 1, end: 3, count: 2, items: [1, 2] }, { start: 3, end: 5, count: 3, items: [3, 4, 5] }]
 * binItems({ array: [0, 0.1, 0.2, 0.3], binWidth: 0.1 })
 * // [{ start: 0, end: 0.1, count: 1, items: [0] }, { start: 0.1, end: 0.2, count: 1, items: [0.1] }, { start: 0.2, end: 0.3, count: 2, items: [0.2, 0.3] }]
 * @see {@link getExtent} Returns the smallest and largest item without binning.
 * @see {@link groupBy} Groups by a key instead of a numeric range.
 */
export function binItems<Item = number>(
    binItemsArguments: BinItemsArgumentsType<Item>,
): HistogramBinType<Item>[] | undefined {
    const { array, binCount, binWidth, start, end } = binItemsArguments;
    const functionName = "binItems";
    if (binCount !== undefined) {
        assertPositiveInteger({
            functionName,
            name: "binCount",
            value: binCount,
        });
    } else if (!(binWidth > 0)) {
        throw numberError(
            { functionName, name: "binWidth", value: binWidth },
            "a positive number",
        );
    }

    if (array.length === 0) return undefined;

    const values = readNumbers(binItemsArguments);
    const rangeStart = start ?? values.reduce((a, b) => Math.min(a, b));
    const rangeEnd = end ?? values.reduce((a, b) => Math.max(a, b));
    if (rangeEnd < rangeStart) {
        throw numberError(
            { functionName, name: "end", value: rangeEnd },
            `at least start ${rangeStart}`,
        );
    }

    const bins = createBins<Item>({
        start: rangeStart,
        end: rangeEnd,
        binCount,
        binWidth,
    });
    values.forEach((value, index) => {
        if (value < rangeStart || value > rangeEnd) return;

        const bin = bins[findBinIndex(bins, value)] as HistogramBinType<Item>;
        bin.items.push(array[index] as Item);
        bin.count += 1;
    });

    return bins;
}

/**
 * Builds the empty bins. Each edge is one division of whole numbers at the
 * decimal scale of the inputs, so it is the decimal it was meant to be.
 */
function createBins<Item>({
    start,
    end,
    binCount,
    binWidth,
}: {
    start: number;
    end: number;
    binCount: number | undefined;
    binWidth: number | undefined;
}): HistogramBinType<Item>[] {
    const scale = getDecimalScale([start, end, binWidth ?? 0]);
    const scaledStart = toScaled(start, scale);
    const scaledSpan = toScaled(end, scale) - scaledStart;

    // An edge is (scaledStart * divisor + scaledStep * index) / (scale * divisor).
    let count: number;
    let scaledStep: number;
    let divisor = 1;
    if (binWidth !== undefined) {
        scaledStep = toScaled(binWidth, scale);
        count = Math.max(1, Math.ceil(scaledSpan / scaledStep));
    } else {
        count = binCount as number;
        // All values are equal: bins of width 1 hold them in the first bin.
        scaledStep = scaledSpan === 0 ? scale : scaledSpan;
        if (scaledSpan !== 0) divisor = count;
    }

    assertResultCount({ functionName: "binItems", count });

    const edgeAt = (index: number): number =>
        (scaledStart * divisor + scaledStep * index) / (scale * divisor);

    return Array.from({ length: count }, (_, index) => ({
        start: edgeAt(index),
        end: edgeAt(index + 1),
        count: 0,
        items: [],
    }));
}

/** Finds the last bin that starts at or below `value`. */
function findBinIndex(
    bins: readonly HistogramBinType<unknown>[],
    value: number,
): number {
    let low = 0;
    let high = bins.length - 1;
    while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if ((bins[middle] as HistogramBinType<unknown>).start <= value) {
            low = middle;
        } else {
            high = middle - 1;
        }
    }

    return low;
}
