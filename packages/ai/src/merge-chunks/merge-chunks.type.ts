import type { CountTokensType } from "../types/chunk.type.js";

/** A chunk that `mergeChunks` can join: its text and its offsets in one document. */
export type MergeableChunkType = {
    /** The chunk's text. */
    text: string;
    /**
     * The offset in the document where the chunk starts, as `String#slice`
     * counts it.
     */
    start: number;
    /** The offset in the document where the chunk ends. Exclusive. */
    end: number;
};

/** One span after overlapping or touching chunks have been joined. */
export type MergedChunkType = {
    /** The joined text. */
    text: string;
    /** The offset in the document where the joined span starts. */
    start: number;
    /** The offset in the document where the joined span ends. Exclusive. */
    end: number;
    /** `countTokens(text)`. */
    tokenCount: number;
    /**
     * The positions in the input `chunks` that went into this span, from
     * smallest to largest.
     */
    indexes: number[];
};

/** The arguments of `mergeChunks`. */
export type MergeChunksArgumentsType = {
    /**
     * The chunks of one document, in any order. A chunk may repeat another or
     * sit inside one.
     */
    chunks: readonly MergeableChunkType[];
    /**
     * The document the chunks were cut from. When it is passed, two chunks
     * with nothing but whitespace between them also join, and that whitespace
     * is kept.
     */
    text?: string;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
};
