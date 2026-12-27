import { getCosineSimilarity } from "@sgx4u/search";
import { describe, expect, it } from "vitest";
import { getDotProduct } from "../get-dot-product/get-dot-product.js";
import { getEuclideanDistance } from "../get-euclidean-distance/get-euclidean-distance.js";
import { randomVectors } from "../utils/random-vectors.util.js";
import { findNearestVectors } from "./find-nearest-vectors.js";

const items = [
    { name: "cat", vector: [1, 0] },
    { name: "car", vector: [0, 1] },
    { name: "kitten", vector: [0.9, 0.1] },
];

/** The names of the matches of a search of the items. */
function names(options: Record<string, unknown>): string[] {
    return findNearestVectors({
        items,
        getVector: (item) => item.vector,
        query: [1, 0],
        ...options,
    }).map(({ item }) => item.name);
}

describe("findNearestVectors", () => {
    it("returns the best first, with options", () => {
        expect(names({})).toEqual(["cat", "kitten", "car"]);
        expect(names({ count: 2 })).toEqual(["cat", "kitten"]);
        expect(names({ minimumScore: 0.5 })).toEqual(["cat", "kitten"]);
        expect(
            names({ filter: (item: { name: string }) => item.name !== "cat" }),
        ).toEqual(["kitten", "car"]);
    });

    it.each(["cosine", "dotProduct", "euclidean"] as const)(
        "gives what a full sort gives with %s",
        (metric) => {
            const vectors = randomVectors(7, 300, 8);
            // Repeated vectors make ties.
            vectors.push(...vectors.slice(0, 20), new Array(8).fill(0));
            for (const [at, query] of randomVectors(8, 5, 8).entries()) {
                const count = [1, 3, 17, 321, 500][at]!;
                const expected = vectors
                    .map((vector, position) => ({
                        position,
                        score:
                            metric === "cosine"
                                ? (getCosineSimilarity({
                                      first: query,
                                      second: vector,
                                  }) ?? 0)
                                : metric === "dotProduct"
                                  ? getDotProduct({
                                        first: query,
                                        second: vector,
                                    })
                                  : -getEuclideanDistance({
                                        first: query,
                                        second: vector,
                                    }),
                    }))
                    .sort(
                        (a, b) => b.score - a.score || a.position - b.position,
                    )
                    .slice(0, count);

                const found = findNearestVectors({
                    items: vectors.map((vector, position) => ({
                        vector,
                        position,
                    })),
                    getVector: (item) => item.vector,
                    query,
                    metric,
                    count,
                });

                // Equal vectors may differ in the last digit between the two
                // cosine formulas, so scores are compared, then positions.
                expect(found).toHaveLength(expected.length);
                found.forEach((match, index) => {
                    expect(match.score).toBeCloseTo(expected[index]!.score, 10);
                });
                expect(
                    found.map((match) => match.item.position).sort(),
                ).toEqual(expected.map((match) => match.position).sort());
            }
        },
    );

    it("scores a zero vector 0 by cosine", () => {
        expect(
            findNearestVectors({
                items: [[0, 0]],
                getVector: (vector) => vector,
                query: [1, 0],
            }),
        ).toEqual([{ item: [0, 0], score: 0 }]);
        expect(
            findNearestVectors({
                items: [[1, 0]],
                getVector: (vector) => vector,
                query: [0, 0],
            })[0]!.score,
        ).toBe(0);
    });

    it("returns nothing for no items", () => {
        expect(
            findNearestVectors({
                items: [] as number[][],
                getVector: (vector) => vector,
                query: [1],
            }),
        ).toEqual([]);
    });

    it.each([
        [{ count: 0 }],
        [{ count: -1 }],
        [{ count: 1.5 }],
        [{ minimumScore: Number.NaN }],
        [{ query: [1, 0, 0] }],
        [{ query: [Number.NaN, 0] }],
        [{ query: [Number.NaN, 0], metric: "dotProduct" }],
    ])("throws for %o", (options) => {
        expect(() => names(options)).toThrow(RangeError);
    });

    it.each(["cosine", "dotProduct", "euclidean"] as const)(
        "throws for a broken item vector with %s",
        (metric) => {
            expect(() =>
                findNearestVectors({
                    items: [[Number.NaN, 0]],
                    getVector: (vector) => vector,
                    query: [1, 0],
                    metric,
                }),
            ).toThrow(
                new RangeError(
                    "findNearestVectors: vector must hold finite numbers, received NaN",
                ),
            );
        },
    );

    it("finds every exact copy at a minimumScore of 1", () => {
        for (const vector of randomVectors(384, 200, 7)) {
            const found = findNearestVectors({
                items: [vector],
                getVector: (item) => item,
                query: [...vector],
                minimumScore: 1,
            });
            expect(found.map((entry) => entry.score)).toEqual([1]);
        }
    });
});
