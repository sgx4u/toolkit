import type { ChunkType, CountTokensType } from "../types/chunk.type.js";

/** A span of a text, as `String#slice` counts it: `end` is exclusive. */
export type RangeType = {
    start: number;
    end: number;
};

/**
 * Makes a check that the text of a span, narrowed by `trimRange`, counts at
 * most `limit` by `count`.
 */
export function createFits(
    text: string,
    count: (text: string) => number,
    limit: number,
): (range: RangeType) => boolean {
    return (range) => {
        const { start, end } = trimRange(text, range);

        return count(text.slice(start, end)) <= limit;
    };
}

/**
 * Narrows a span so it starts at the first line that holds text and ends
 * after the last character that is not whitespace. The indent of that first
 * line is kept.
 *
 * @returns The narrowed span. It is empty, with `start` equal to `end`, when the span holds only whitespace.
 * @example
 * trimRange("\n\n  a b \n", { start: 0, end: 9 }) // { start: 2, end: 7 }
 */
export function trimRange(text: string, { start, end }: RangeType): RangeType {
    const slice = text.slice(start, end);
    const trimmedLength = slice.trimEnd().length;
    if (trimmedLength === 0) return { start, end: start };
    const firstTextIndex = slice.search(/\S/);
    const indent = slice.slice(0, firstTextIndex);
    const lineStart =
        Math.max(indent.lastIndexOf("\n"), indent.lastIndexOf("\r")) + 1;

    return { start: start + lineStart, end: start + trimmedLength };
}

/** Makes the chunk of a span of a text, narrowed by `trimRange`, and counts it. */
export function createChunk(
    text: string,
    countTokens: CountTokensType,
    span: RangeType,
): ChunkType {
    const { start, end } = trimRange(text, span);
    const chunk = text.slice(start, end);

    return { text: chunk, start, end, tokenCount: countTokens(chunk) };
}
