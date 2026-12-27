import type { ChunkType } from "../types/chunk.type.js";
import {
    listAtoms,
    packTextAtoms,
    paragraphRank,
} from "../utils/atoms.util.js";
import { readChunkOptions } from "../utils/chunk-options.util.js";
import { createChunk, createFits, trimRange } from "../utils/range.util.js";
import type { ChunkTextArgumentsType } from "./chunk-text.type.js";

/**
 * Splits a text into chunks of at most `maxTokens` tokens, in order.
 *
 * The call takes the text itself, which uses every default, or one arguments
 * object. A text that fits is one chunk, and an empty text or one of only
 * whitespace gives `[]`. A chunk ends at the largest natural boundary
 * available: a blank line, then a line break, then the end of a sentence, then
 * a word, then a single character. A punctuation mark stays with its word.
 * Sentences, words and characters are found with `Intl.Segmenter` for
 * `locale`.
 *
 * With `overlapTokens` above 0, a chunk starts by repeating the end of the
 * chunk before it: at most `overlapTokens` tokens, starting at the start of a
 * sentence, a line or a paragraph, and less when the chunk would not fit
 * otherwise. With `overlapTokens: 0` nothing is repeated.
 *
 * For every chunk, `text` is `input.slice(start, end)` and `tokenCount` is
 * `countTokens(text)`. A chunk's text has no blank line at its start and no
 * whitespace at its end. Every part of the input that is not whitespace is in
 * at least one chunk. The input is not changed.
 *
 * @returns The chunks, in the order of the text.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `overlapTokens` is not a non-negative integer below `maxTokens`.
 * @throws {@link RangeError} When one character, with the indent of its line, counts more than `maxTokens`.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and the text has to be cut into sentences, words or characters.
 * @decision A `maxTokens` too small for one character throws instead of returning a chunk above the limit, because callers rely on the limit.
 * @example
 * chunkText({ text: "One two three. Four five six.", maxTokens: 4, overlapTokens: 0, countTokens: (text) => text.split(/\s+/).length })
 * // [{ text: "One two three.", start: 0, end: 14, tokenCount: 3 }, { text: "Four five six.", start: 15, end: 29, tokenCount: 3 }]
 * @see {@link chunkMarkdown} Splits Markdown at its headings and keeps code blocks whole.
 * @see {@link truncateTextToTokens} Keeps the start of a text instead of splitting it.
 * @see {@link chunkCode} Splits source code at blank lines and indentation.
 * @see {@link chunkHtml} Splits HTML between block elements.
 * @see {@link chunkJson} Splits a JSON value into valid JSON chunks.
 * @see {@link chunkTable} Splits tabular data and repeats the header.
 * @see {@link chunkTranscript} Splits SRT or WebVTT text on cue boundaries.
 * @see {@link mergeChunks} Joins chunks of one document that overlap or touch.
 * @see {@link expandChunk} Widens a retrieved chunk into the text around it.
 */
export function chunkText(input: string | ChunkTextArgumentsType): ChunkType[] {
    const { text, ...options } =
        typeof input === "string" ? { text: input } : input;
    const { maxTokens, overlapTokens, countTokens, locale } = readChunkOptions(
        "chunkText",
        options,
    );
    const range = trimRange(text, { start: 0, end: text.length });
    if (range.start === range.end) return [];

    const fits = createFits(text, countTokens, maxTokens);
    const atoms = listAtoms({
        text,
        range,
        rank: paragraphRank,
        fits,
        locale,
        functionName: "chunkText",
        maxTokens,
    });

    return packTextAtoms({
        text,
        atoms,
        fits,
        countTokens,
        overlapTokens,
    }).map((span) => createChunk(text, countTokens, span));
}
