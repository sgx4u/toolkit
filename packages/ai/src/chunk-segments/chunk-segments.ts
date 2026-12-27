import { readChunkOptions } from "../utils/chunk-options.util.js";
import { chunkTexts } from "../utils/segments.util.js";
import type {
    ChunkSegmentsArgumentsType,
    SegmentChunkType,
} from "./chunk-segments.type.js";

/**
 * Splits a list of segments into chunks of at most `maxTokens` tokens, and says
 * which segments each chunk comes from.
 *
 * Use it when an answer has to name its source: the pages of a PDF, the turns
 * of a meeting, the timed lines of a speech model. `segments.slice(start, end)`
 * are the segments of a chunk, so their page numbers or speakers are one step
 * away. Short segments share a chunk, joined with a line break. A segment is
 * cut only when it does not fit alone, as {@link chunkText} cuts a text, and
 * each part names that segment. A segment without text is skipped, and no
 * segments give `[]`.
 *
 * With `overlapTokens` above 0, a chunk starts by repeating the end of the
 * chunk before it, from the start of a segment or a sentence. The input is not
 * changed.
 *
 * @returns The chunks, in the order of the segments.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `overlapTokens` is not a non-negative integer below `maxTokens`.
 * @throws {@link RangeError} When one character, with the indent of its line, counts more than `maxTokens`.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and a segment has to be cut into sentences, words or characters.
 * @example
 * const pages = [
 *     { page: 7, text: "One two." },
 *     { page: 8, text: "Three four." },
 *     { page: 9, text: "Five six." },
 * ];
 * chunkSegments({
 *     segments: pages,
 *     maxTokens: 4,
 *     overlapTokens: 0,
 *     countTokens: (text) => text.trim().split(/\s+/).filter(Boolean).length,
 * })
 * // [{ text: "One two.\nThree four.", start: 0, end: 2, tokenCount: 4 }, { text: "Five six.", start: 2, end: 3, tokenCount: 2 }]
 * @see {@link chunkTranscript} Reads SRT or WebVTT text itself.
 * @see {@link chunkBySimilarity} Splits segments where their embeddings diverge.
 * @see {@link chunkText} Splits one text.
 */
export function chunkSegments({
    segments,
    ...input
}: ChunkSegmentsArgumentsType): SegmentChunkType[] {
    const options = readChunkOptions("chunkSegments", input);
    const filled = [...segments.entries()].filter(
        ([, { text }]) => text.trim() !== "",
    );
    if (filled.length === 0) return [];

    return chunkTexts({
        texts: filled.map(([, { text }]) => text),
        options,
        functionName: "chunkSegments",
    }).map(({ text, tokenCount, first, last }) => ({
        text,
        start: filled[first]![0],
        end: filled[last]![0] + 1,
        tokenCount,
    }));
}
