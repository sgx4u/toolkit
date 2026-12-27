import type { RedactionRangeType } from "../types/redaction.type.js";

/**
 * Sorts ranges and makes them not overlap, without losing a covered
 * character. The one that starts first, then the longer one, stays whole. One
 * that runs past it starts where it ends, and one inside it is left out.
 *
 * @example
 * separateRanges([{ start: 2, end: 8 }, { start: 0, end: 5 }])
 * // [{ start: 0, end: 5 }, { start: 5, end: 8 }]
 */
export function separateRanges<Range extends RedactionRangeType>(
    ranges: Range[],
): Range[] {
    const sorted = [...ranges].sort(
        (first, second) => first.start - second.start || second.end - first.end,
    );
    const separated: Range[] = [];
    let coveredUntil = 0;
    for (const range of sorted) {
        if (range.end <= coveredUntil) continue;
        separated.push({
            ...range,
            start: Math.max(range.start, coveredUntil),
        });
        coveredUntil = range.end;
    }

    return separated;
}
