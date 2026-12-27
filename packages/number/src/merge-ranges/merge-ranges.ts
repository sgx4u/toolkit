import type { MergeRangesArgumentsType } from "./merge-ranges.type.js";
import type { NumberRangeType } from "../types/number-range.type.js";
import { addDecimals } from "../utils/decimal.util.js";

/**
 * Sorts ranges of numbers and joins those that overlap or touch.
 *
 * Both ends are part of a range. The result is a list of separate objects with
 * `start` and `end`, in ascending order; the input is not changed. An empty list
 * gives an empty list. The gap between two ranges is measured in decimal. A
 * bound that is not finite, a range that ends before it starts, or a
 * `maximumGap` that is not a finite number of 0 or more gives `undefined`.
 *
 * @example
 * mergeRanges([{ start: 5, end: 8 }, { start: 1, end: 6 }]) // [{ start: 1, end: 8 }]
 * mergeRanges({ ranges: [{ start: 1, end: 3 }, { start: 4, end: 6 }], maximumGap: 1 }) // [{ start: 1, end: 6 }]
 * @see {@link parseNumberRanges} Reads ranges from text.
 */
export function mergeRanges(
    input: readonly NumberRangeType[] | MergeRangesArgumentsType,
): NumberRangeType[] | undefined {
    const { ranges, maximumGap = 0 } =
        "ranges" in input ? input : { ranges: input };
    if (!Number.isFinite(maximumGap) || maximumGap < 0) return undefined;
    if (!ranges.every(isRange)) return undefined;

    const sorted = [...ranges].sort((left, right) => left.start - right.start);
    const merged: NumberRangeType[] = [];
    for (const { start, end } of sorted) {
        const last = merged.at(-1);
        // Decimal arithmetic is slow, so it is left for ranges that do not meet.
        if (
            last !== undefined &&
            (start <= last.end ||
                (maximumGap > 0 &&
                    start <= (addDecimals(last.end, maximumGap) ?? Infinity)))
        ) {
            last.end = Math.max(last.end, end);
        } else {
            merged.push({ start, end });
        }
    }

    return merged;
}

/** Whether both bounds are finite and in order. */
function isRange({ start, end }: NumberRangeType): boolean {
    return Number.isFinite(start) && Number.isFinite(end) && start <= end;
}
