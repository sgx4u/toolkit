import type { CountTokensType } from "../chunk-text/chunk-text.type.js";
import { countLeadingFits } from "./count-leading-fits.util.js";
import type { TextSegmentersType } from "./text-segmenters.util.js";

/** A half-open UTF-16 range of the source string. */
export type TextSpanType = {
    start: number;
    end: number;
};

/**
 * Splits `[start, end)` into the largest natural pieces that each fit.
 *
 * The order is a blank line, a line break, a sentence, a word, then a
 * grapheme. Pieces stay on grapheme boundaries. A grapheme that itself
 * exceeds `maxTokens` throws.
 */
export function splitTextToFit(splitArguments: {
    text: string;
    start: number;
    end: number;
    maxTokens: number;
    countTokens: CountTokensType;
    segmenters: TextSegmentersType;
    functionName: string;
    optionPrefix: string;
}): TextSpanType[] {
    return splitRegion(splitArguments);
}

/**
 * Longest end offset of a natural prefix of `[start, end)` that `fits`.
 *
 * The cut is a blank line, line break, sentence, or word boundary. It
 * never lands inside a word, because the caller can close its chunk at
 * the previous boundary and carry the whole word into the next chunk.
 * Returns `undefined` when not even the first word fits. The prefix is
 * empty only when `start >= end`.
 */
export function longestNaturalEnd(longestArguments: {
    text: string;
    start: number;
    end: number;
    fits: (endOffset: number) => boolean;
    segmenters: TextSegmentersType;
}): number | undefined {
    const { text, start, end, fits, segmenters } = longestArguments;
    if (start >= end) return undefined;
    if (fits(end)) return end;

    const parts = nextWholeWordBoundaries(text, start, end, segmenters);
    if (parts === undefined) return undefined;

    let bestEnd: number | undefined;
    for (const part of parts) {
        if (fits(part.end)) {
            bestEnd = part.end;
            continue;
        }
        // A gap between word parts is already a boundary and needs no finer cut.
        if (bestEnd === undefined || part.start === bestEnd) {
            const finerEnd = longestNaturalEnd({
                text,
                start: part.start,
                end: part.end,
                fits,
                segmenters,
            });
            if (finerEnd !== undefined) bestEnd = finerEnd;
        }
        break;
    }
    return bestEnd;
}

/**
 * Moves `contentStart` back to the longest sentence-aligned overlap that fits.
 *
 * The overlap is a suffix of `[rangeStart, contentStart)` and is never more
 * than `overlapTokens`. The full window through `contentEnd` stays within
 * `maxTokens`. `acceptBoundary` rejects a start that would cut a protected
 * Markdown block. When nothing qualifies, the start stays at `contentStart`.
 */
export function sentenceOverlapStart(overlapArguments: {
    text: string;
    rangeStart: number;
    contentStart: number;
    contentEnd: number;
    overlapTokens: number;
    maxTokens: number;
    countTokens: CountTokensType;
    sentenceSegmenter: Intl.Segmenter;
    acceptBoundary?: (boundary: number) => boolean;
}): number {
    const {
        text,
        rangeStart,
        contentStart,
        contentEnd,
        overlapTokens,
        maxTokens,
        countTokens,
        sentenceSegmenter,
        acceptBoundary,
    } = overlapArguments;

    if (overlapTokens === 0 || rangeStart >= contentStart) return contentStart;

    const region = text.slice(rangeStart, contentStart);
    let bestStart = contentStart;
    let bestLength = 0;

    for (const segment of sentenceSegmenter.segment(region)) {
        const boundary = rangeStart + segment.index;
        if (boundary > contentStart) continue;
        if (acceptBoundary !== undefined && !acceptBoundary(boundary)) continue;

        const overlapCount = countTokens(text.slice(boundary, contentStart));
        if (overlapCount > overlapTokens) continue;
        const fullCount = countTokens(text.slice(boundary, contentEnd));
        if (fullCount > maxTokens) continue;

        const overlapLength = contentStart - boundary;
        if (overlapLength > bestLength) {
            bestStart = boundary;
            bestLength = overlapLength;
        }
    }

    return bestStart;
}

function splitRegion(splitArguments: {
    text: string;
    start: number;
    end: number;
    maxTokens: number;
    countTokens: CountTokensType;
    segmenters: TextSegmentersType;
    functionName: string;
    optionPrefix: string;
}): TextSpanType[] {
    const {
        text,
        start,
        end,
        maxTokens,
        countTokens,
        segmenters,
        functionName,
        optionPrefix,
    } = splitArguments;
    if (start >= end) return [];

    const slice = text.slice(start, end);
    if (countTokens(slice) <= maxTokens) return [{ start, end }];

    const parts =
        nextWholeWordBoundaries(text, start, end, segmenters) ??
        splitBySegmenter(text, start, end, segmenters.grapheme);
    if (parts === undefined) {
        throw new RangeError(
            `${functionName}: expected "${optionPrefix}.maxTokens" to fit every grapheme, but received maxTokens ${maxTokens} for a grapheme of ${countTokens(slice)} tokens at offset ${start}.`,
        );
    }

    const pieces: TextSpanType[] = [];
    for (const part of parts) {
        const nested = splitRegion({
            text,
            start: part.start,
            end: part.end,
            maxTokens,
            countTokens,
            segmenters,
            functionName,
            optionPrefix,
        });
        for (const piece of nested) pieces.push(piece);
    }
    return pieces;
}

function nextWholeWordBoundaries(
    text: string,
    start: number,
    end: number,
    segmenters: TextSegmentersType,
): TextSpanType[] | undefined {
    return (
        splitByBlankLines(text, start, end) ??
        splitByLines(text, start, end) ??
        splitBySegmenter(text, start, end, segmenters.sentence) ??
        splitBySegmenter(text, start, end, segmenters.word)
    );
}

function splitByBlankLines(
    text: string,
    start: number,
    end: number,
): TextSpanType[] | undefined {
    return splitByMatches(
        text,
        start,
        end,
        /(?:\r\n|\n|\r)[ \t]*(?:\r\n|\n|\r)+/g,
    );
}

function splitByLines(
    text: string,
    start: number,
    end: number,
): TextSpanType[] | undefined {
    return splitByMatches(text, start, end, /\r\n|\n|\r/g);
}

/**
 * Attaches each match to the preceding piece so the spans cover `[start, end)`.
 */
function splitByMatches(
    text: string,
    start: number,
    end: number,
    pattern: RegExp,
): TextSpanType[] | undefined {
    const slice = text.slice(start, end);
    const spans: TextSpanType[] = [];
    let cursor = 0;

    for (const match of slice.matchAll(pattern)) {
        const matchStart = match.index as number;
        const matchEnd = matchStart + match[0].length;
        // `matchAll` moves past a zero-length match. Skip it so the span is not empty.
        if (matchEnd <= cursor) continue;
        spans.push({ start: start + cursor, end: start + matchEnd });
        cursor = matchEnd;
    }

    if (spans.length === 0) return undefined;
    if (cursor < slice.length) {
        spans.push({ start: start + cursor, end });
    }
    if (spans.length < 2) return undefined;
    return spans;
}

function splitBySegmenter(
    text: string,
    start: number,
    end: number,
    segmenter: Intl.Segmenter,
): TextSpanType[] | undefined {
    const slice = text.slice(start, end);
    const spans: TextSpanType[] = [];

    for (const segment of segmenter.segment(slice)) {
        const segmentStart = start + segment.index;
        const segmentEnd = segmentStart + segment.segment.length;
        // Skip an empty segment so it is not stored as a span.
        if (segmentEnd <= segmentStart) continue;
        spans.push({ start: segmentStart, end: segmentEnd });
    }

    if (spans.length < 2) return undefined;
    return spans;
}

/**
 * Packs contiguous spans up to `maxTokens`.
 *
 * The token count is measured on the joined slice, not added from the parts,
 * because a counter is not required to be additive.
 */
export function packTextSpans(packArguments: {
    text: string;
    spans: readonly TextSpanType[];
    maxTokens: number;
    overlapTokens: number;
    countTokens: CountTokensType;
}): TextSpanType[] {
    const { text, spans, maxTokens, overlapTokens, countTokens } =
        packArguments;
    const packed: TextSpanType[] = [];
    let index = 0;

    while (index < spans.length) {
        const first = spans[index] as TextSpanType;
        const budget = contentBudget(packed.length, maxTokens, overlapTokens);
        let runEnd = index + 1;
        while (runEnd < spans.length) {
            const previous = spans[runEnd - 1] as TextSpanType;
            const next = spans[runEnd] as TextSpanType;
            if (next.start !== previous.end) break;
            runEnd += 1;
        }
        // The first span is always kept, as before. Further contiguous
        // spans are accepted by bisection so a large budget does not
        // re-count a growing prefix once per span.
        const additional = countLeadingFits(runEnd - index - 1, (offset) => {
            const last = spans[index + 1 + offset] as TextSpanType;
            return countTokens(text.slice(first.start, last.end)) <= budget;
        });
        const last = spans[index + additional] as TextSpanType;
        packed.push({ start: first.start, end: last.end });
        index += 1 + additional;
    }

    return packed;
}

/**
 * Token budget for a chunk's new content.
 *
 * The first chunk can use the whole ceiling. Later chunks leave
 * `overlapTokens` free so sentence overlap can be added without passing
 * `maxTokens`. A single piece may still be larger than that reserve; the
 * overlap step shrinks itself to fit.
 */
export function contentBudget(
    packedCount: number,
    maxTokens: number,
    overlapTokens: number,
): number {
    if (packedCount === 0 || overlapTokens === 0) return maxTokens;
    return Math.max(1, maxTokens - overlapTokens);
}
