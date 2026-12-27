import type { ChunkOptionsType } from "../types/chunk.type.js";

export type ChunkHtmlArgumentsType = ChunkOptionsType & {
    /** The HTML to split. */
    html: string;
};
