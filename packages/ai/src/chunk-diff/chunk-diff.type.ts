import type { ChunkOptionsType, ChunkType } from "../types/chunk.type.js";

/** One chunk of a diff. */
export type DiffChunkType = Omit<ChunkType, "text" | "start" | "end"> & {
    /**
     * The chunk as a diff of its own: each file starts with its header and
     * each hunk with its `@@` line, counted for the lines the chunk holds.
     */
    text: string;
    /**
     * The files the chunk holds a part of, in order: the new path, or the old
     * one of a deleted file, without `a/` or `b/`.
     */
    paths: string[];
    /** The offset in the diff where the part this chunk covers starts. */
    start: number;
    /** The offset in the diff where that part ends. Exclusive. */
    end: number;
};

export type ChunkDiffArgumentsType = Omit<ChunkOptionsType, "overlapTokens"> & {
    /** A unified diff, such as the output of `git diff`. */
    diff: string;
};
