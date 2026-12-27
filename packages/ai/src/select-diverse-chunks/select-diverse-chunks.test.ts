import { describe, expect, it } from "vitest";
import { selectDiverseChunks } from "./select-diverse-chunks.js";

type Item = { text: string; embedding: number[] };

const cats: Item = { text: "cats", embedding: [0.95, 0.3] };
const kittens: Item = { text: "kittens", embedding: [0.9, 0.4] };
const rockets: Item = { text: "rockets", embedding: [0.7, -0.7] };

describe("selectDiverseChunks", () => {
    it("returns an empty list for no items or a limit of 0", () => {
        expect(
            selectDiverseChunks({
                items: [],
                queryEmbedding: [1, 0],
                limit: 2,
            }),
        ).toEqual([]);
        expect(
            selectDiverseChunks({
                items: [cats],
                queryEmbedding: [1, 0],
                limit: 0,
            }),
        ).toEqual([]);
    });

    it("picks the most relevant item first, then a diverse one", () => {
        expect(
            selectDiverseChunks({
                items: [cats, kittens, rockets],
                queryEmbedding: [1, 0],
                limit: 2,
            }),
        ).toEqual([cats, rockets]);
    });

    it("picks by relevance only when relevanceWeight is 1", () => {
        expect(
            selectDiverseChunks({
                items: [cats, kittens, rockets],
                queryEmbedding: [1, 0],
                limit: 2,
                relevanceWeight: 1,
            }).map((item) => item.text),
        ).toEqual(["cats", "kittens"]);
    });

    it("keeps the earliest item on a tie", () => {
        const first: Item = { text: "first", embedding: [1, 0] };
        const second: Item = { text: "second", embedding: [1, 0] };

        expect(
            selectDiverseChunks({
                items: [first, second],
                queryEmbedding: [1, 0],
                limit: 1,
            }),
        ).toEqual([first]);
    });

    it("picks every item when limit is above the list length", () => {
        expect(
            selectDiverseChunks({
                items: [cats, rockets],
                queryEmbedding: [1, 0],
                limit: 5,
                relevanceWeight: 1,
            }),
        ).toEqual([cats, rockets]);
    });

    it("reads embeddings with getEmbedding", () => {
        const items = [
            { name: "cats", vector: [1, 0] },
            { name: "rockets", vector: [0, 1] },
        ];

        expect(
            selectDiverseChunks({
                items,
                queryEmbedding: [1, 0],
                limit: 1,
                getEmbedding: (item) => item.vector,
            }),
        ).toEqual([items[0]]);
    });

    it("returns the same item objects", () => {
        const picked = selectDiverseChunks({
            items: [cats, rockets],
            queryEmbedding: [1, 0],
            limit: 2,
        });

        expect(picked[0]).toBe(cats);
    });

    it("throws a RangeError for a bad limit or relevanceWeight", () => {
        expect(() =>
            selectDiverseChunks({
                items: [cats],
                queryEmbedding: [1, 0],
                limit: -1,
            }),
        ).toThrow(
            new RangeError(
                "selectDiverseChunks: limit must be a non-negative integer, received -1",
            ),
        );
        expect(() =>
            selectDiverseChunks({
                items: [cats],
                queryEmbedding: [1, 0],
                limit: 1.5,
            }),
        ).toThrow(
            new RangeError(
                "selectDiverseChunks: limit must be a non-negative integer, received 1.5",
            ),
        );
        expect(() =>
            selectDiverseChunks({
                items: [cats],
                queryEmbedding: [1, 0],
                limit: 1,
                relevanceWeight: 1.5,
            }),
        ).toThrow(
            new RangeError(
                "selectDiverseChunks: relevanceWeight must be from 0 to 1, received 1.5",
            ),
        );
    });

    it("throws a RangeError when embedding lengths differ", () => {
        expect(() =>
            selectDiverseChunks({
                items: [cats],
                queryEmbedding: [1, 0, 0],
                limit: 1,
            }),
        ).toThrow(
            new RangeError(
                "selectDiverseChunks: vectors must have the same length, received 3 and 2",
            ),
        );
    });

    it("picks the item most similar to the query first at any weight", () => {
        const picked = selectDiverseChunks({
            items: [
                { text: "far", embedding: [0, 1] },
                { text: "near", embedding: [1, 0] },
            ],
            queryEmbedding: [1, 0],
            limit: 1,
            relevanceWeight: 0,
        });

        expect(picked.map((item) => item.text)).toEqual(["near"]);
    });

    it("counts a negative similarity to a picked item", () => {
        const picked = selectDiverseChunks({
            items: [
                { text: "query-like", embedding: [1, 0] },
                { text: "opposite", embedding: [-1, 0] },
                { text: "orthogonal", embedding: [0, 1] },
            ],
            queryEmbedding: [1, 0],
            limit: 2,
        });

        expect(picked.map((item) => item.text)).toEqual([
            "query-like",
            "opposite",
        ]);
    });

    it("matches a brute-force MMR walk on random lists", () => {
        for (let seed = 1; seed <= 40; seed += 1) {
            const items = randomItems(seed);
            const limit = 1 + (seed % 4);
            const relevanceWeight = (seed % 5) / 4;
            expect(
                selectDiverseChunks({
                    items,
                    queryEmbedding: [1, 0],
                    limit,
                    relevanceWeight,
                }),
            ).toEqual(bruteForce(items, [1, 0], limit, relevanceWeight));
        }
    });

    it("picks from a long list in reasonable time", () => {
        const items = Array.from({ length: 2_000 }, (_, index) => ({
            text: `i${index}`,
            embedding: [Math.cos(index / 100), Math.sin(index / 100)],
        }));
        const started = Date.now();
        const picked = selectDiverseChunks({
            items,
            queryEmbedding: [1, 0],
            limit: 20,
        });
        expect(picked).toHaveLength(20);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("does not change its arguments", () => {
        const items = Object.freeze([
            Object.freeze({ text: "cats", embedding: Object.freeze([1, 0]) }),
        ]);
        const options = Object.freeze({
            items,
            queryEmbedding: Object.freeze([1, 0]),
            limit: 1,
        });

        expect(selectDiverseChunks(options)[0]).toBe(items[0]);
    });

    it("refuses an embedding that holds NaN", () => {
        const items = [{ embedding: [1, 0] }, { embedding: [Number.NaN, 0] }];
        const message =
            "selectDiverseChunks: vector must hold finite numbers, received NaN";

        expect(() =>
            selectDiverseChunks({ items, queryEmbedding: [1, 0], limit: 2 }),
        ).toThrow(new RangeError(message));
        expect(() =>
            selectDiverseChunks({
                items: items.slice(0, 1),
                queryEmbedding: [Number.NaN, 0],
                limit: 1,
            }),
        ).toThrow(new RangeError(message));
    });

    it("gives an embedding of zeros a similarity of 0", () => {
        const items = [
            { embedding: [-1, 0] },
            { embedding: [0, 0] },
            { embedding: [1, 0] },
        ];

        expect(
            selectDiverseChunks({
                items,
                queryEmbedding: [1, 0],
                limit: 3,
                relevanceWeight: 1,
            }),
        ).toEqual([items[2], items[1], items[0]]);
    });
});

/** Builds a short list from a seed. */
function randomItems(seed: number): Item[] {
    let state = seed >>> 0;
    const next = (): number => {
        state = (state * 1664525 + 1013904223) >>> 0;

        return state;
    };
    const items: Item[] = [];
    const count = 3 + (next() % 5);
    for (let index = 0; index < count; index += 1) {
        const angle = (next() % 16) / 16;
        items.push({
            text: `i${index}`,
            embedding: [
                Math.cos(angle * 2 * Math.PI),
                Math.sin(angle * 2 * Math.PI),
            ],
        });
    }

    return items;
}

/** The same MMR choice, written independently. */
function bruteForce(
    items: Item[],
    queryEmbedding: number[],
    limit: number,
    relevanceWeight: number,
): Item[] {
    const remaining = items.map((item, index) => ({ item, index }));
    const picked: Item[] = [];
    while (picked.length < limit && remaining.length > 0) {
        let best = 0;
        let bestScore = Number.NEGATIVE_INFINITY;
        for (let index = 0; index < remaining.length; index += 1) {
            const candidate = remaining[index]!;
            let nearest = picked.length === 0 ? 0 : Number.NEGATIVE_INFINITY;
            for (const chosen of picked) {
                nearest = Math.max(
                    nearest,
                    cosine(candidate.item.embedding, chosen.embedding),
                );
            }
            const relevance = cosine(queryEmbedding, candidate.item.embedding);
            const score =
                picked.length === 0
                    ? relevance
                    : relevanceWeight * relevance -
                      (1 - relevanceWeight) * nearest;
            if (score > bestScore) {
                bestScore = score;
                best = index;
            }
        }
        picked.push(remaining[best]!.item);
        remaining.splice(best, 1);
    }

    return picked;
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
