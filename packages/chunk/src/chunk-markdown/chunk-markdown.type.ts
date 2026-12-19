import type { ChunkOptionsType, ChunkType } from "../types/chunk.type.js";

export type ChunkMarkdownArgumentsType = ChunkOptionsType & {
    /** The Markdown document to split. */
    markdown: string;
};

export type MarkdownChunkType = ChunkType & {
    /**
     * The titles of the headings the chunk's start is under, outermost first.
     * A chunk that starts with a heading is under that heading. It is `[]`
     * before the first heading.
     */
    headingPath: string[];
};
