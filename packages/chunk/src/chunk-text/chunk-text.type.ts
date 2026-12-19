import type { ChunkOptionsType } from "../types/chunk.type.js";

export type ChunkTextArgumentsType = ChunkOptionsType & {
    /** The text to split. */
    text: string;
};
