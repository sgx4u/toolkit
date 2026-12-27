import type { NumberRangeType } from "../types/number-range.type.js";

/** One whole number, or two with a hyphen or an en dash between them. */
const rangePattern = /^(\d+)(?:\s*[-–]\s*(\d+))?$/;

/**
 * Reads a list such as `1-3, 5, 8-10` as ranges of whole numbers.
 *
 * Items are separated by commas. Each is one number or two with a hyphen or an
 * en dash, and both ends are part of the range. Spaces around a number are
 * ignored, but a space inside one, as in `1 000`, is not allowed. The ranges
 * come in the order written, with repeats and overlaps kept, and a single number
 * is a range that starts and ends with it. A range is never expanded into its
 * numbers, so `1-999999999` is one small object. Empty text, an empty item, a
 * range that ends before it starts, a sign, a decimal point or a number that is
 * not a safe integer gives `undefined`.
 *
 * @example
 * parseNumberRanges("1-3, 5") // [{ start: 1, end: 3 }, { start: 5, end: 5 }]
 * parseNumberRanges("5-1") // undefined
 * @see {@link mergeRanges} Sorts the ranges and joins those that meet.
 */
export function parseNumberRanges(text: string): NumberRangeType[] | undefined {
    const ranges: NumberRangeType[] = [];
    for (const item of text.split(",")) {
        const range = readRange(item.trim());
        if (range === undefined) return undefined;
        ranges.push(range);
    }

    return ranges;
}

/** One item of the list as a range. */
function readRange(item: string): NumberRangeType | undefined {
    const match = rangePattern.exec(item);
    if (match === null) return undefined;

    const [, first = "", last = first] = match;
    const start = Number(first);
    const end = Number(last);

    return start <= end && Number.isSafeInteger(end)
        ? { start, end }
        : undefined;
}
