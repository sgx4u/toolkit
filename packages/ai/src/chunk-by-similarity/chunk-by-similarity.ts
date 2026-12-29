import { getPercentile } from "@sgx4u/number";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import { getUnitSimilarity, toUnitVectors } from "../utils/vector.util.js";
import type {
    ChunkBySimilarityArgumentsType,
    SimilarityChunkType,
    SimilaritySegmentType,
} from "./chunk-by-similarity.type.js";

/**
 * Splits embedded sentences or paragraphs into chunks of similar neighbours.
 *
 * The caller splits a document into sentences or paragraphs with any sentence
 * splitter and embeds each piece with any model. This function needs no model
 * of its own. It compares each pair of neighbours by cosine similarity and
 * starts a new chunk at a breakpoint. With `threshold`, a breakpoint is a
 * pair whose similarity is below that value. Otherwise a breakpoint is a pair
 * whose distance (`1` minus the similarity) is above the `percentile` of every
 * neighbour distance, 95 by default. With `maxTokens`, a chunk that would
 * pass the limit is also cut between segments, as late as possible. A single
 * segment over the limit throws `RangeError`. Each chunk's `text` is its
 * segments joined with `separator`. `start` and `end` are indexes of
 * segments, and `end` is exclusive. `tokenCount` is present when tokens are
 * counted. An empty list gives `[]`. The input is not changed.
 *
 * Similarities within `1e-7` of 1 count as 1, so rounding never splits
 * segments whose embeddings point the same way. An embedding of zeros has a
 * similarity of 0 with every other.
 *
 * @returns The chunks, in the order of the document.
 * @throws {@link RangeError} When `maxTokens` is passed and is not a positive integer.
 * @throws {@link RangeError} When `threshold` is passed and is not from -1 to 1.
 * @throws {@link RangeError} When `percentile` is not from 0 to 100.
 * @throws {@link RangeError} When two embeddings have different lengths, or one holds `NaN` or `Infinity`.
 * @throws {@link RangeError} When a segment alone counts more than `maxTokens`.
 * @example
 * chunkBySimilarity({
 *     segments: [
 *         { text: "Cats sit.", embedding: [1, 0] },
 *         { text: "Cats sleep.", embedding: [1, 0] },
 *         { text: "Rockets fly.", embedding: [0, 1] },
 *     ],
 *     threshold: 0.5,
 * }).map((chunk) => chunk.text)
 * // ["Cats sit. Cats sleep.", "Rockets fly."]
 * @see {@link chunkSegments} Splits segments by size alone, without embeddings.
 * @see {@link selectDiverseChunks} Picks items that match a query and differ from each other.
 * @see {@link chunkMessages} Splits a chat history between messages, with the same `start` and `end`.
 * @see {@link chunkText} Splits a plain text into chunks that fit a token limit.
 */
export function chunkBySimilarity({
    segments,
    maxTokens,
    countTokens,
    threshold,
    percentile = 95,
    separator = " ",
}: ChunkBySimilarityArgumentsType): SimilarityChunkType[] {
    if (maxTokens !== undefined) {
        assertMaxTokens("chunkBySimilarity", maxTokens);
    }
    if (threshold !== undefined) {
        assertThreshold(threshold);
    } else {
        assertPercentile(percentile);
    }
    if (segments.length === 0) return [];

    const count =
        countTokens ??
        (maxTokens === undefined ? undefined : estimateTokenCount);
    const joinTexts = (start: number, end: number): string =>
        segments
            .slice(start, end)
            .map(({ text }) => text)
            .join(separator);
    const breakpoints = listBreakpoints(segments, threshold, percentile);
    const chunks: SimilarityChunkType[] = [];
    let start = 0;

    while (start < segments.length) {
        const groupEnd = findGroupEnd(breakpoints, start);
        const end =
            maxTokens === undefined
                ? groupEnd
                : findLastFit(
                      start,
                      groupEnd,
                      (candidate) =>
                          count!(joinTexts(start, candidate)) <= maxTokens,
                  );
        if (end === start) {
            throw new RangeError(
                `chunkBySimilarity: maxTokens must be at least the token count of the segment at index ${start}, received ${maxTokens}`,
            );
        }

        const text = joinTexts(start, end);
        chunks.push({
            text,
            segments: segments.slice(start, end),
            start,
            end,
            ...(count && { tokenCount: count(text) }),
        });
        start = end;
    }

    return chunks;
}

/**
 * Checks that a similarity threshold is from -1 to 1.
 *
 * @throws {@link RangeError} When `threshold` is outside -1 to 1.
 */
function assertThreshold(threshold: number): void {
    if (!(threshold >= -1 && threshold <= 1)) {
        throw new RangeError(
            `chunkBySimilarity: threshold must be from -1 to 1, received ${threshold}`,
        );
    }
}

/**
 * Checks that a percentile is from 0 to 100.
 *
 * @throws {@link RangeError} When `percentile` is outside 0 to 100.
 */
function assertPercentile(percentile: number): void {
    if (!(percentile >= 0 && percentile <= 100)) {
        throw new RangeError(
            `chunkBySimilarity: percentile must be from 0 to 100, received ${percentile}`,
        );
    }
}

/** Tells for each segment but the last whether a chunk ends after it. */
function listBreakpoints(
    segments: readonly SimilaritySegmentType[],
    threshold: number | undefined,
    percentile: number,
): boolean[] {
    const units = toUnitVectors({
        functionName: "chunkBySimilarity",
        items: segments,
        getVector: ({ embedding }) => embedding,
    });
    const similarities = units
        .slice(1)
        .map((unit, index) => getUnitSimilarity(units[index]!, unit));
    if (threshold !== undefined) {
        return similarities.map((similarity) => similarity < threshold);
    }

    const distances = similarities.map((similarity) => 1 - similarity);
    const cutoff = getPercentile({ array: distances, percentile });

    return distances.map((distance) => distance > cutoff!);
}

/** The exclusive end of the run from `start` with no breakpoint inside it. */
function findGroupEnd(breakpoints: readonly boolean[], start: number): number {
    const last = breakpoints.indexOf(true, start);

    return (last === -1 ? breakpoints.length : last) + 1;
}
