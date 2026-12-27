import { describe, expect, it } from "vitest";
import { chunkBySimilarity } from "./chunk-by-similarity.js";
import type { SimilaritySegmentType } from "./chunk-by-similarity.type.js";

const countChars = (text: string): number => text.length;

const cats: SimilaritySegmentType = {
    text: "Cats sit.",
    embedding: [1, 0],
};
const catsSleep: SimilaritySegmentType = {
    text: "Cats sleep.",
    embedding: [1, 0],
};
const rockets: SimilaritySegmentType = {
    text: "Rockets fly.",
    embedding: [0, 1],
};

describe("chunkBySimilarity", () => {
    it("returns no chunk for an empty list", () => {
        expect(chunkBySimilarity({ segments: [] })).toEqual([]);
    });

    it("returns one segment as one chunk of the same object", () => {
        const chunks = chunkBySimilarity({ segments: [cats] });

        expect(chunks).toHaveLength(1);
        expect(chunks[0]!.segments[0]).toBe(cats);
        expect(chunks[0]).toEqual({
            text: "Cats sit.",
            segments: [cats],
            start: 0,
            end: 1,
        });
    });

    it("starts a new chunk where neighbour similarity falls below the threshold", () => {
        expect(
            chunkBySimilarity({
                segments: [cats, catsSleep, rockets],
                threshold: 0.5,
            }),
        ).toEqual([
            {
                text: "Cats sit. Cats sleep.",
                segments: [cats, catsSleep],
                start: 0,
                end: 2,
            },
            {
                text: "Rockets fly.",
                segments: [rockets],
                start: 2,
                end: 3,
            },
        ]);
    });

    it("keeps a pair whose similarity equals the threshold", () => {
        expect(
            chunkBySimilarity({
                segments: [cats, rockets],
                threshold: 0,
            }),
        ).toHaveLength(1);
    });

    it("joins segments with the given separator", () => {
        expect(
            chunkBySimilarity({
                segments: [cats, catsSleep],
                threshold: 0.5,
                separator: "\n",
            })[0]!.text,
        ).toBe("Cats sit.\nCats sleep.");
    });

    it("splits on the default percentile of neighbour distances", () => {
        const segments = embeddingLine([
            [1, 0],
            [0.99, 0.01],
            [0.98, 0.02],
            [0, 1],
            [0.01, 0.99],
        ]);

        expect(
            chunkBySimilarity({ segments }).map((chunk) => [
                chunk.start,
                chunk.end,
            ]),
        ).toEqual([
            [0, 3],
            [3, 5],
        ]);
    });

    it("does not split when every neighbour distance is the same", () => {
        const chunks = chunkBySimilarity({
            segments: [
                { text: "a", embedding: [1, 14, 0] },
                { text: "b", embedding: [6, 1, 15] },
                { text: "a", embedding: [1, 14, 0] },
            ],
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual(["a b a"]);
    });

    it("does not split two segments on the default percentile", () => {
        expect(chunkBySimilarity({ segments: [cats, rockets] })).toHaveLength(
            1,
        );
    });

    it("never splits on similarity when percentile is 100", () => {
        const segments = embeddingLine([
            [1, 0],
            [0, 1],
            [1, 0],
        ]);

        expect(chunkBySimilarity({ segments, percentile: 100 })).toHaveLength(
            1,
        );
    });

    it("keeps segments together when their embeddings differ only in length", () => {
        const embedding = [0.12, -0.53, 0.7, 0.31, 0.9, -0.04, 0.26, 0.61];
        const segments = [1, 2, 3, 0.1, 7].map((factor, index) => ({
            text: `s${index}`,
            embedding: embedding.map((value) => value * factor),
        }));

        expect(chunkBySimilarity({ segments })).toHaveLength(1);
        expect(chunkBySimilarity({ segments, threshold: 1 })).toHaveLength(1);
    });

    it("refuses an embedding that holds NaN", () => {
        const segments = [
            { text: "a", embedding: [1, 0] },
            { text: "b", embedding: [Number.NaN, 0] },
        ];

        expect(() => chunkBySimilarity({ segments, threshold: 0.5 })).toThrow(
            new RangeError(
                "chunkBySimilarity: vector must hold finite numbers, received NaN",
            ),
        );
    });

    it("cuts a chunk that would pass maxTokens, as late as possible", () => {
        const segments: SimilaritySegmentType[] = [
            { text: "aa", embedding: [1, 0] },
            { text: "bb", embedding: [1, 0] },
            { text: "cc", embedding: [1, 0] },
        ];

        expect(
            chunkBySimilarity({
                segments,
                threshold: 0.5,
                maxTokens: 5,
                countTokens: countChars,
                separator: " ",
            }),
        ).toEqual([
            {
                text: "aa bb",
                segments: [segments[0], segments[1]],
                start: 0,
                end: 2,
                tokenCount: 5,
            },
            {
                text: "cc",
                segments: [segments[2]],
                start: 2,
                end: 3,
                tokenCount: 2,
            },
        ]);
    });

    it("counts tokens when countTokens is passed without maxTokens", () => {
        expect(
            chunkBySimilarity({
                segments: [cats, catsSleep],
                threshold: 0.5,
                countTokens: countChars,
            })[0]!.tokenCount,
        ).toBe("Cats sit. Cats sleep.".length);
    });

    it("throws when one segment does not fit alone", () => {
        expect(() =>
            chunkBySimilarity({
                segments: [{ text: "abcd", embedding: [1, 0] }],
                maxTokens: 2,
                countTokens: countChars,
            }),
        ).toThrow(
            new RangeError(
                "chunkBySimilarity: maxTokens must be at least the token count of the segment at index 0, received 2",
            ),
        );
    });

    it("throws a RangeError for a bad maxTokens, threshold or percentile", () => {
        expect(() =>
            chunkBySimilarity({
                segments: [cats],
                maxTokens: 0,
            }),
        ).toThrow(
            new RangeError(
                "chunkBySimilarity: maxTokens must be a positive integer, received 0",
            ),
        );
        expect(() =>
            chunkBySimilarity({
                segments: [cats],
                threshold: 1.5,
            }),
        ).toThrow(
            new RangeError(
                "chunkBySimilarity: threshold must be from -1 to 1, received 1.5",
            ),
        );
        expect(() =>
            chunkBySimilarity({
                segments: [cats],
                percentile: -1,
            }),
        ).toThrow(
            new RangeError(
                "chunkBySimilarity: percentile must be from 0 to 100, received -1",
            ),
        );
    });

    it("throws a RangeError when embedding lengths differ", () => {
        expect(() =>
            chunkBySimilarity({
                segments: [
                    { text: "a", embedding: [1, 0] },
                    { text: "b", embedding: [1] },
                ],
                threshold: 0,
            }),
        ).toThrow(
            new RangeError(
                "chunkBySimilarity: vectors must have the same length, received 2 and 1",
            ),
        );
    });

    it("matches a brute-force split on random documents", () => {
        for (let seed = 1; seed <= 40; seed += 1) {
            const segments = randomSegments(seed);
            const threshold = seed % 2 === 0 ? 0.2 : undefined;
            const percentile = 80 + (seed % 20);
            const maxTokens = seed % 3 === 0 ? 8 + (seed % 5) : undefined;
            const options =
                threshold === undefined
                    ? maxTokens === undefined
                        ? { segments, percentile, countTokens: countChars }
                        : {
                              segments,
                              percentile,
                              maxTokens,
                              countTokens: countChars,
                          }
                    : maxTokens === undefined
                      ? { segments, threshold, countTokens: countChars }
                      : {
                            segments,
                            threshold,
                            maxTokens,
                            countTokens: countChars,
                        };
            let chunks;
            try {
                chunks = chunkBySimilarity(options);
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
                expect(() => bruteForce(options)).toThrow(RangeError);
                continue;
            }
            expect(chunks).toEqual(bruteForce(options));
        }
    });

    it("splits a long document in reasonable time", () => {
        const segments = Array.from({ length: 4_000 }, (_, index) => ({
            text: "one two",
            embedding: index < 2_000 ? [1, 0] : [0, 1],
        }));
        const started = Date.now();
        const chunks = chunkBySimilarity({
            segments,
            threshold: 0.5,
            maxTokens: 40,
            countTokens: countChars,
        });
        expect(chunks.at(-1)?.end).toBe(4_000);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("does not change its arguments", () => {
        const embedding = Object.freeze([1, 0]);
        const segments = Object.freeze([
            Object.freeze({ text: "Hi", embedding }),
        ]);
        const options = Object.freeze({
            segments,
            threshold: 0.5,
        });

        expect(chunkBySimilarity(options)[0]!.segments[0]).toBe(segments[0]);
    });
});

/** Builds segments whose texts are their indexes. */
function embeddingLine(
    embeddings: readonly (readonly number[])[],
): SimilaritySegmentType[] {
    return embeddings.map((embedding, index) => ({
        text: `s${index}`,
        embedding,
    }));
}

/** Builds a short document from a seed. */
function randomSegments(seed: number): SimilaritySegmentType[] {
    let state = seed >>> 0;
    const next = (): number => {
        state = (state * 1664525 + 1013904223) >>> 0;

        return state;
    };
    const segments: SimilaritySegmentType[] = [];
    const count = 3 + (next() % 6);
    for (let index = 0; index < count; index += 1) {
        const angle = (next() % 8) / 8;
        segments.push({
            text: "x".repeat(1 + (next() % 4)),
            embedding: [Math.cos(angle * Math.PI), Math.sin(angle * Math.PI)],
        });
    }

    return segments;
}

/** The same split, written independently. */
function bruteForce(options: {
    segments: readonly SimilaritySegmentType[];
    threshold?: number;
    percentile?: number;
    maxTokens?: number;
    countTokens: (text: string) => number;
}): {
    text: string;
    segments: SimilaritySegmentType[];
    start: number;
    end: number;
    tokenCount: number;
}[] {
    const { segments, threshold, maxTokens, countTokens } = options;
    const percentile = options.percentile ?? 95;
    const similarities: number[] = [];
    for (let index = 0; index < segments.length - 1; index += 1) {
        similarities.push(
            cosine(segments[index]!.embedding, segments[index + 1]!.embedding),
        );
    }
    const breakpoints = similarities.map((similarity) => {
        if (threshold !== undefined) return similarity < threshold;
        const distances = similarities.map((value) => 1 - value);
        return 1 - similarity > percentileSlow(distances, percentile);
    });
    const chunks = [];
    let start = 0;
    while (start < segments.length) {
        let end = start + 1;
        while (end < segments.length && !breakpoints[end - 1]) {
            const nextText = segments
                .slice(start, end + 1)
                .map((segment) => segment.text)
                .join(" ");
            if (maxTokens !== undefined && countTokens(nextText) > maxTokens) {
                break;
            }
            end += 1;
        }
        const text = segments
            .slice(start, end)
            .map((segment) => segment.text)
            .join(" ");
        if (maxTokens !== undefined && countTokens(text) > maxTokens) {
            throw new RangeError("too big");
        }
        chunks.push({
            text,
            segments: segments.slice(start, end),
            start,
            end,
            tokenCount: countTokens(text),
        });
        start = end;
    }

    return chunks;
}

/** Cosine similarity of two vectors, written independently. */
function cosine(left: ArrayLike<number>, right: ArrayLike<number>): number {
    let dotProduct = 0;
    let leftSquared = 0;
    let rightSquared = 0;
    for (let index = 0; index < left.length; index += 1) {
        dotProduct += left[index]! * right[index]!;
        leftSquared += left[index]! * left[index]!;
        rightSquared += right[index]! * right[index]!;
    }
    if (leftSquared === 0 || rightSquared === 0) return 0;

    return dotProduct / (Math.sqrt(leftSquared) * Math.sqrt(rightSquared));
}

/** Percentile with linear interpolation, written independently. */
function percentileSlow(values: readonly number[], percentile: number): number {
    const sorted = [...values].sort((left, right) => left - right);
    const rank = ((sorted.length - 1) * percentile) / 100;
    const lower = Math.floor(rank);
    const upper = Math.ceil(rank);
    const weight = rank - lower;

    return sorted[lower]! + (sorted[upper]! - sorted[lower]!) * weight;
}
