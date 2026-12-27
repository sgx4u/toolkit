import type { ChunkOptionsType } from "../types/chunk.type.js";

/** One chunk of a subtitle transcript. */
export type TranscriptChunkType = {
    /** The cue texts of the chunk, with tags and cue settings removed. */
    text: string;
    /** The start time of the first cue in the chunk, in milliseconds. */
    start: number;
    /** The end time of the last cue in the chunk, in milliseconds. */
    end: number;
    /** `countTokens(text)`. Never more than `maxTokens`. */
    tokenCount: number;
    /**
     * The speakers named by WebVTT `<v>` tags in the chunk, in the order they
     * first appear. Empty when no cue names a speaker.
     */
    speakers: string[];
};

/** The arguments of `chunkTranscript`. */
export type ChunkTranscriptArgumentsType = ChunkOptionsType & {
    /** The SRT or WebVTT text. */
    transcript: string;
};
