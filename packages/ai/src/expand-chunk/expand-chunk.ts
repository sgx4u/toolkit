import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type { ChunkType } from "../types/chunk.type.js";
import { assertNonNegativeInteger } from "../utils/assert.util.js";
import { findFittingEnd, findFittingStart } from "../utils/atoms.util.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import { createChunk, createFits } from "../utils/range.util.js";
import type { RangeType } from "../utils/range.util.js";
import type { ExpandChunkArgumentsType } from "./expand-chunk.type.js";

/**
 * Widens a chunk into the text of its document around it, up to a token limit,
 * so a model reads more than the passage a search found.
 *
 * Text is added before and after the chunk, about the same number of tokens on
 * each side, and what one side cannot use goes to the other. A side is cut at
 * the largest natural boundary: whole paragraphs, then whole lines, sentences
 * and words. Nothing is added on a side rather than part of a word, as the
 * locale finds words. The result has no blank line at its start and no
 * whitespace at its end, so whitespace at those edges of the chunk is left out
 * too; the rest of the chunk is always kept.
 *
 * `start` and `end` must be offsets into `text`, as the chunks of `chunkText`
 * and `chunkCode` have, and those of `chunkMarkdown` whose text is the slice
 * of the document. The index or time ranges of other chunk functions are not
 * offsets. The text is read as plain text, so in Markdown the result can start
 * or end inside a code fence or a table.
 *
 * @returns The wider chunk: `text` is `document.slice(start, end)` of the document passed as `text`.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer, `start` and `end` are not integers with `0 <= start <= end <= text.length`, or the chunk alone counts more than `maxTokens`.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and text has to be cut into sentences or words.
 * @example
 * expandChunk({
 *     text: "One two. Three four. Five six. Seven eight. Nine ten.",
 *     start: 21,
 *     end: 30,
 *     maxTokens: 6,
 *     countTokens: (text) => text.split(/\s+/).filter(Boolean).length,
 * })
 * // { text: "Three four. Five six. Seven eight.", start: 9, end: 43, tokenCount: 6 }
 * @see {@link chunkText} Splits a text into chunks that this function can widen.
 * @see {@link mergeChunks} Joins widened chunks that overlap.
 */
export function expandChunk({
    text,
    start,
    end,
    maxTokens,
    countTokens = estimateTokenCount,
    locale = "en",
}: ExpandChunkArgumentsType): ChunkType {
    assertMaxTokens("expandChunk", maxTokens);
    assertOffsets(text, start, end);
    const { tokenCount } = createChunk(text, countTokens, { start, end });
    if (tokenCount > maxTokens) {
        throw new RangeError(
            `expandChunk: maxTokens must be at least the token count of the chunk, received ${maxTokens}`,
        );
    }

    const fits = createFits(text, countTokens, maxTokens);
    const before = text.slice(0, start);
    /** Finds where the longest addition before the chunk starts, for a span that ends at `spanEnd`. */
    const findSpanStart = (
        spanEnd: number,
        spanFits: (range: RangeType) => boolean,
    ): number =>
        findFittingEnd({
            text: before,
            locale,
            wholeWords: true,
            fits: (from) => spanFits({ start: from, end: spanEnd }),
        });

    const half = tokenCount + Math.floor((maxTokens - tokenCount) / 2);
    const firstStart = findSpanStart(end, createFits(text, countTokens, half));
    const spanEnd =
        end +
        findFittingStart({
            text: text.slice(end),
            locale,
            wholeWords: true,
            fits: (length) => fits({ start: firstStart, end: end + length }),
        });
    // What the text after the chunk left over goes to the text before it.
    const spanStart = Math.min(firstStart, findSpanStart(spanEnd, fits));

    return createChunk(text, countTokens, { start: spanStart, end: spanEnd });
}

/** Throws when `start` and `end` are not the offsets of a span of the text. */
function assertOffsets(text: string, start: number, end: number): void {
    assertNonNegativeInteger({
        functionName: "expandChunk",
        name: "start",
        value: start,
    });
    if (!Number.isInteger(end) || end < start || end > text.length) {
        throw new RangeError(
            `expandChunk: end must be an integer from start to text.length, received ${end}`,
        );
    }
}
