import { toIndex } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { StringUnitType } from "../types/string-unit.type.js";
import type {
    SplitByRangesArgumentsType,
    SplitByRangesPartType,
} from "./split-by-ranges.type.js";

/** A range in code units, with its place in the given list. */
type SpanType<Range> = {
    start: number;
    end: number;
    order: number;
    range: Range;
};

/**
 * Splits `text` at the given positions into parts, each with the ranges that
 * cover it.
 *
 * Use it to draw marks from positions, such as fuzzy matches, cited passages
 * or found phone numbers. Each part is `{ text, ranges }`, the parts are in
 * order, and joining every `text` gives the input exactly. The text is cut
 * where any range starts or ends, so overlapping and nested ranges are all
 * listed on the parts they share, and touching ranges stay in separate parts.
 * A position inside a grapheme widens the range to take the whole grapheme, so
 * an emoji is never split. The point between `\r` and `\n` still counts as a
 * boundary; with `unit: "grapheme"` the two are one unit. A range that is
 * empty or reversed is left out. An empty text gives `[]`. Each part lists
 * every range over it, so the result of many ranges that all cover one another
 * grows with the square of their number. Nothing throws and no input is
 * mutated.
 *
 * @example
 * splitByRanges({ text: "Hello world", ranges: [{ start: 6, end: 11 }] })
 * // [{ text: "Hello ", ranges: [] }, { text: "world", ranges: [{ start: 6, end: 11 }] }]
 * splitByRanges({ text: "abc", ranges: [{ start: 0, end: 2, id: "a" }, { start: 1, end: 3, id: "b" }] })
 * // [{ text: "a", ranges: [{ start: 0, end: 2, id: "a" }] },
 * //  { text: "b", ranges: [{ start: 0, end: 2, id: "a" }, { start: 1, end: 3, id: "b" }] },
 * //  { text: "c", ranges: [{ start: 1, end: 3, id: "b" }] }]
 * splitByRanges({ text: "😀!", ranges: [{ start: 0, end: 1 }], unit: "codeUnit" })
 * // [{ text: "😀", ranges: [{ start: 0, end: 1 }] }, { text: "!", ranges: [] }]
 * splitByRanges({ text: "", ranges: [] }) // []
 * @see {@link splitByMatches} Splits the text on the matches of a search.
 * @see {@link splitByLinks} Splits the text around the addresses in it.
 */
export function splitByRanges<Range extends { start: number; end: number }>({
    text,
    ranges,
    unit = "codeUnit",
}: SplitByRangesArgumentsType<Range>): SplitByRangesPartType<Range>[] {
    return cutAtSpans(text, toSpans(text, ranges, unit));
}

/**
 * Turns the ranges into code-unit spans that start and end on a boundary,
 * without the empty and reversed ones, sorted by start.
 */
function toSpans<Range extends { start: number; end: number }>(
    text: string,
    ranges: readonly Range[],
    unit: StringUnitType,
): SpanType<Range>[] {
    const offsets =
        unit === "codeUnit"
            ? undefined
            : listOffsets(splitIntoUnits(text, unit));
    const length = offsets === undefined ? text.length : offsets.length - 1;
    const boundaries = listBoundaries(text);
    const spans: SpanType<Range>[] = [];
    for (const [order, range] of ranges.entries()) {
        const first = toIndex(range.start, length);
        const last = toIndex(range.end, length);
        if (first >= last) continue;

        const start = offsets === undefined ? first : offsets[first]!;
        const end = offsets === undefined ? last : offsets[last]!;
        const from = findFirstAtLeast(boundaries, start);
        spans.push({
            start: boundaries[from] === start ? start : boundaries[from - 1]!,
            end: boundaries[findFirstAtLeast(boundaries, end)]!,
            order,
            range,
        });
    }

    return spans.sort((first, second) => first.start - second.start);
}

/** Cuts `text` at both ends of every span; `spans` are sorted by start. */
function cutAtSpans<Range extends { start: number; end: number }>(
    text: string,
    spans: readonly SpanType<Range>[],
): SplitByRangesPartType<Range>[] {
    const cuts = new Set([0, text.length]);
    for (const span of spans) cuts.add(span.start).add(span.end);
    const places = [...cuts].sort((first, second) => first - second);

    const parts: SplitByRangesPartType<Range>[] = [];
    let open: SpanType<Range>[] = [];
    let next = 0;
    for (let index = 1; index < places.length; index += 1) {
        const start = places[index - 1]!;
        open = open.filter((span) => span.end > start);
        for (; next < spans.length && spans[next]!.start <= start; next += 1) {
            open.push(spans[next]!);
        }

        open.sort((first, second) => first.order - second.order);
        parts.push({
            text: text.slice(start, places[index]),
            ranges: open.map((span) => span.range),
        });
    }

    return parts;
}

/** The code-unit index where each unit starts, and the end of the last. */
function listOffsets(units: readonly string[]): number[] {
    const offsets = [0];
    let offset = 0;
    for (const unit of units) {
        offset += unit.length;
        offsets.push(offset);
    }

    return offsets;
}

/**
 * The code-unit indexes where `text` may be cut, in order: every grapheme
 * boundary, and the point between `\r` and `\n`.
 */
function listBoundaries(text: string): number[] {
    const boundaries = [0];
    let offset = 0;
    for (const grapheme of splitIntoUnits(text)) {
        if (grapheme === "\r\n") boundaries.push(offset + 1);
        offset += grapheme.length;
        boundaries.push(offset);
    }

    return boundaries;
}

/** The place of the first of the sorted `values` that is at least `target`. */
function findFirstAtLeast(values: readonly number[], target: number): number {
    let low = 0;
    let high = values.length - 1;
    while (low < high) {
        const middle = (low + high) >> 1;
        if (values[middle]! < target) low = middle + 1;
        else high = middle;
    }

    return low;
}
