import { randomVectors } from "../utils/random-vectors.util.js";
import { describe, expect, it } from "vitest";
import { deduplicateBySimilarity } from "./deduplicate-by-similarity.js";

const getVector = (vector: number[]) => vector;

describe("deduplicateBySimilarity", () => {
    it("keeps the earlier of near copies", () => {
        const items = [
            [1, 0],
            [1, 0.01],
            [0, 1],
        ];
        const kept = deduplicateBySimilarity({
            items,
            getVector,
            minimumScore: 0.99,
        });
        expect(kept).toEqual([items[0], items[2]]);
        expect(kept[0]).toBe(items[0]);
    });

    it("compares with kept items only", () => {
        const items = [
            [1, 0],
            [1, 0.4],
            [1, 0.9],
        ];
        expect(
            deduplicateBySimilarity({ items, getVector, minimumScore: 0.9 }),
        ).toEqual([items[0], items[2]]);
    });

    it("keeps zero vectors apart and handles no items", () => {
        expect(
            deduplicateBySimilarity({
                items: [[0], [0]],
                getVector,
                minimumScore: 0.5,
            }),
        ).toHaveLength(2);
        expect(
            deduplicateBySimilarity({
                items: [],
                getVector,
                minimumScore: 0.5,
            }),
        ).toEqual([]);
    });

    it.each([
        [{ items: [[1], [1, 2]], minimumScore: 0.5 }],
        [{ items: [[Number.NaN]], minimumScore: 0.5 }],
        [{ items: [[1]], minimumScore: Number.NaN }],
    ])("throws for %o", (options) => {
        expect(() =>
            deduplicateBySimilarity({ ...options, getVector }),
        ).toThrow(RangeError);
    });

    it("drops every exact copy at a minimumScore of 1", () => {
        const vectors = randomVectors(384, 200, 7);
        expect(
            deduplicateBySimilarity({
                items: [...vectors, ...vectors.map((vector) => [...vector])],
                getVector: (vector) => vector,
                minimumScore: 1,
            }),
        ).toHaveLength(200);
    });
});
