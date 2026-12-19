import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type { ChunkOptionsType, CountTokensType } from "../types/chunk.type.js";

/** The chunk options with every default filled in. */
export type ResolvedChunkOptionsType = {
    maxTokens: number;
    overlapTokens: number;
    countTokens: CountTokensType;
    locale: string;
};

/**
 * Fills in the defaults of the chunk options and checks the two sizes.
 *
 * @throws {@link RangeError} When `maxTokens` is not a positive integer, or `overlapTokens` is not a non-negative integer below `maxTokens`.
 */
export function readChunkOptions(
    functionName: string,
    options: ChunkOptionsType,
): ResolvedChunkOptionsType {
    const maxTokens = options.maxTokens ?? 800;
    assertMaxTokens(functionName, maxTokens);
    const overlapTokens = options.overlapTokens ?? Math.floor(maxTokens * 0.15);
    if (
        !Number.isInteger(overlapTokens) ||
        overlapTokens < 0 ||
        overlapTokens >= maxTokens
    ) {
        throw new RangeError(
            `${functionName}: overlapTokens must be a non-negative integer below maxTokens, received ${overlapTokens}`,
        );
    }

    return {
        maxTokens,
        overlapTokens,
        countTokens: options.countTokens ?? estimateTokenCount,
        locale: options.locale ?? "en",
    };
}

/**
 * Checks that a token limit is a whole number of at least 1.
 *
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 */
export function assertMaxTokens(functionName: string, maxTokens: number): void {
    if (!Number.isInteger(maxTokens) || maxTokens < 1) {
        throw new RangeError(
            `${functionName}: maxTokens must be a positive integer, received ${maxTokens}`,
        );
    }
}
