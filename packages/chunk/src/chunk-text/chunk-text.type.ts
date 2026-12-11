/**
 * One slice of a chunked document.
 *
 * `start` and `end` are UTF-16 offsets into the input, the same indexes
 * `String#slice` uses. For `chunkText`, `text` is `input.slice(start, end)`.
 * `chunkMarkdown` can reopen a code fence or repeat a table header, and then
 * `text` is longer than that slice. `start` and `end` still mark the
 * original span.
 */
export type ChunkType = {
    /** The chunk text, including overlap from the previous chunk when any. */
    text: string;

    /** Zero-based position of this chunk in the returned list. */
    index: number;

    /** UTF-16 offset where this chunk starts in the input. */
    start: number;

    /** UTF-16 offset where this chunk ends in the input. Exclusive. */
    end: number;

    /** `countTokens(text)`. Never greater than `maxTokens`. */
    tokenCount: number;

    /**
     * Heading titles in force at the chunk's `start`, outermost first.
     *
     * Plain `chunkText` always returns an empty array. Titles do not include
     * the `#` marks or a setext underline.
     */
    headingPath: string[];
};

/**
 * Counts tokens in `text`.
 *
 * The return value must be a non-negative finite number. `chunkText` throws
 * `RangeError` when it is not.
 */
export type CountTokensType = (text: string) => number;

/**
 * Built-in chunk sizes.
 *
 * `"default"` is 800 tokens with 120 tokens of overlap. `"openai"` is 800
 * with 400, matching OpenAI file search `auto`. An explicit `maxTokens` or
 * `overlapTokens` on the same call replaces the preset number.
 */
export type ChunkPresetType = "default" | "openai";

/** Arguments for `chunkText` and `chunkMarkdown`. */
export type ChunkArgumentsType = {
    /** The document to split. */
    text: string;

    /**
     * Hard ceiling for `ChunkType.tokenCount`, in tokens.
     *
     * @defaultValue 800
     */
    maxTokens?: number;

    /**
     * Maximum overlap with the previous chunk, in tokens.
     *
     * Overlap starts on a sentence boundary and is never larger than this.
     * It is also shrunk so the chunk still fits in `maxTokens`.
     *
     * @defaultValue 120
     */
    overlapTokens?: number;

    /**
     * Counts tokens for ceilings, overlap, and `ChunkType.tokenCount`.
     *
     * A longer text must never count fewer tokens than a text it starts
     * or ends with. Packing and the split of a fence or table grow text at
     * the end, and the overlap search grows it at the front; both rely on
     * that to stop early instead of measuring every candidate.
     * A counter that breaks the rule can pack a shorter group than the
     * longest one that fits. Each chunk still stays within `maxTokens`.
     *
     * @defaultValue estimateTokenCount
     */
    countTokens?: CountTokensType;

    /**
     * BCP 47 tag passed to `Intl.Segmenter` for sentences, words, and graphemes.
     *
     * @defaultValue "en"
     */
    locale?: string;

    /**
     * Replaces the default 800 / 120 pair before explicit sizes are applied.
     *
     * @defaultValue "default"
     */
    preset?: ChunkPresetType;
};
