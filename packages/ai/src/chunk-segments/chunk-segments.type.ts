import type { ChunkOptionsType } from "../types/chunk.type.js";

/** One chunk of a list of segments. */
export type SegmentChunkType = {
    /** The texts of the segments, joined with a line break. */
    text: string;
    /** The index of the first segment the chunk holds text of. */
    start: number;
    /** The index after the last segment the chunk holds text of. Exclusive. */
    end: number;
    /** `countTokens(text)`. Never more than `maxTokens`. */
    tokenCount: number;
};

/** The arguments of `chunkSegments`. */
export type ChunkSegmentsArgumentsType = ChunkOptionsType & {
    /**
     * The segments in order, such as the pages of a document. Other fields,
     * such as a page number, are ignored: read them with `start` and `end`.
     */
    segments: readonly {
        /** The text of the segment. */
        text: string;
    }[];
};
