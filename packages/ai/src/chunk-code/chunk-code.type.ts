import type { ChunkOptionsType } from "../types/chunk.type.js";

export type ChunkCodeArgumentsType = ChunkOptionsType & {
    /** The source code to split. */
    code: string;
};
