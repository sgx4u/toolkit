import type { CountTokensType } from "../types/chunk.type.js";

/** One piece of a document, with the embedding of that piece. */
export type SimilaritySegmentType = {
    /** The text of the sentence or paragraph. */
    text: string;
    /** The embedding of `text`, from any model. Every segment of one call has the same length. */
    embedding: ArrayLike<number>;
};

/** One chunk of similar neighbouring segments. */
export type SimilarityChunkType = {
    /** The texts of `segments`, joined with `separator`. */
    text: string;
    /** The segments of the chunk, the same objects in the same order. */
    segments: SimilaritySegmentType[];
    /** The index of the first segment of the chunk in the input. */
    start: number;
    /** The index after the last segment of the chunk. */
    end: number;
    /**
     * `countTokens(text)`, when tokens were counted. Present when `maxTokens`
     * or `countTokens` is passed. Never more than `maxTokens` when that limit
     * is passed.
     */
    tokenCount?: number;
};

/** How `chunkBySimilarity` finds a breakpoint between two neighbours. */
type SimilarityBreakpointType =
    | {
          /**
           * Starts a new chunk between two neighbours whose cosine similarity
           * is below this value. A number from -1 to 1. Passing `percentile`
           * with it is a type error.
           */
          threshold: number;
          percentile?: undefined;
      }
    | {
          threshold?: undefined;
          /**
           * Starts a new chunk between two neighbours whose distance
           * (`1` minus the cosine similarity) is above this percentile of
           * every neighbour distance. A number from 0 to 100. Passing
           * `threshold` with it is a type error.
           *
           * @defaultValue 95
           */
          percentile?: number;
      };

/** The arguments of `chunkBySimilarity`. */
export type ChunkBySimilarityArgumentsType = {
    /**
     * The sentences or paragraphs of one document, in order, each with its
     * embedding. Split the document with any sentence splitter, then embed
     * each piece with any model.
     */
    segments: readonly SimilaritySegmentType[];
    /**
     * The most tokens one chunk may hold, counted on the joined text. A
     * positive integer. A chunk that would pass the limit is cut between
     * segments, as late as possible. Leave it out for no token limit.
     */
    maxTokens?: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes. Used when `maxTokens` is passed, and when this function is
     * passed so each chunk can carry `tokenCount`.
     *
     * @defaultValue `estimateTokenCount`, when tokens are counted
     */
    countTokens?: CountTokensType;
    /**
     * The text written between the texts of two segments of one chunk.
     *
     * @defaultValue " "
     */
    separator?: string;
} & SimilarityBreakpointType;
