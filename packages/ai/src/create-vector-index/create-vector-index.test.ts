import { describe, expect, it, vi } from "vitest";
import { findNearestVectors } from "../find-nearest-vectors/find-nearest-vectors.js";
import { randomVectors } from "../utils/random-vectors.util.js";
import { createVectorIndex } from "./create-vector-index.js";

/** An index of three vectors. */
function sample() {
    const index = createVectorIndex();
    index.add({ id: "cat", vector: [2, 0] });
    index.add({ id: "car", vector: [0, 1] });
    index.add({ id: "none", vector: [0, 0] });

    return index;
}

describe("createVectorIndex", () => {
    it("adds, searches and removes", () => {
        const index = sample();
        expect(index.size).toBe(3);
        expect(index.search({ query: [5, 0], count: 2 })).toEqual([
            { id: "cat", score: 1 },
            { id: "car", score: 0 },
        ]);
        expect(index.search({ query: [1, 0], minimumScore: 0.5 })).toEqual([
            { id: "cat", score: 1 },
        ]);
        expect(
            index.search({ query: [1, 0], filter: (id) => id !== "cat" }),
        ).toEqual([
            { id: "car", score: 0 },
            { id: "none", score: 0 },
        ]);
        expect(index.remove("cat")).toBe(true);
        expect(index.remove("cat")).toBe(false);
        expect(index.size).toBe(2);
    });

    it("replaces a vector and keeps the place of its id", () => {
        const index = sample();
        index.add({ id: "cat", vector: [0, 1] });
        expect(index.search({ query: [0, 1], count: 1 })[0]!.id).toBe("cat");
        expect(index.size).toBe(3);
    });

    it("keeps a copy of the vector", () => {
        const index = createVectorIndex();
        const vector = [1, 0];
        index.add({ id: "a", vector });
        vector[0] = 0;
        expect(index.search({ query: [1, 0] })[0]!.score).toBe(1);
    });

    it("takes another length once it is empty, or for its only id", () => {
        const index = createVectorIndex();
        index.add({ id: "a", vector: [1, 0] });
        index.add({ id: "a", vector: [1, 0, 0] });
        index.remove("a");
        index.add({ id: "b", vector: [1] });
        expect(index.search({ query: [1] })).toEqual([{ id: "b", score: 1 }]);
    });

    it("searches an empty index", () => {
        expect(createVectorIndex().search({ query: [1, 2] })).toEqual([]);
    });

    it("ranks as findNearestVectors does", () => {
        const vectors = randomVectors(3, 200, 16);
        const index = createVectorIndex();
        vectors.forEach((vector, at) => index.add({ id: `${at}`, vector }));
        for (const query of randomVectors(4, 5, 16)) {
            const expected = findNearestVectors({
                items: Array.from(vectors.keys()),
                getVector: (at) => vectors[at]!,
                query,
                count: 10,
            });
            const found = index.search({ query, count: 10 });
            expect(found.map((match) => match.id)).toEqual(
                expected.map((match) => `${match.item}`),
            );
            found.forEach((match, at) => {
                expect(match.score).toBeCloseTo(expected[at]!.score, 5);
            });
        }
    });

    it("comes back the same through JSON", () => {
        const index = createVectorIndex();
        randomVectors(5, 30, 6).forEach((vector, at) =>
            index.add({ id: `${at}`, vector }),
        );
        const copy = createVectorIndex();
        expect(copy.fromJson(index.toJson())).toBe(true);
        expect(copy.toJson()).toBe(index.toJson());
        const query = [1, 2, 3, 4, 5, 6];
        expect(copy.search({ query })).toEqual(index.search({ query }));
        expect(() => copy.add({ id: "x", vector: [1] })).toThrow(RangeError);
    });

    it("reads an empty index", () => {
        const index = sample();
        expect(index.fromJson(createVectorIndex().toJson())).toBe(true);
        expect(index.size).toBe(0);
        index.add({ id: "a", vector: [1] });
    });

    it.each([
        "",
        "null",
        "7",
        "{}",
        '{"version":2,"items":[]}',
        '{"version":1,"items":[1]}',
        '{"version":1,"items":[["a"]]}',
        '{"version":1,"items":[["a","@@"]]}',
        '{"version":1,"items":[["a","AACAPw=="],["a","AACAPw=="]]}',
        '{"version":1,"items":[["a","AACAPw=="],["b","AACAPwAAAAA="]]}',
        '{"version":1,"items":[["a","AADAfw=="]]}',
        '{"version":1,"items":[["a","AAAAQA=="]]}',
    ])("refuses %s and changes nothing", (text) => {
        const index = sample();
        expect(index.fromJson(text)).toBe(false);
        expect(index.size).toBe(3);
    });

    it.each([
        [{ query: [1] }],
        [{ query: [1, Number.NaN] }],
        [{ query: [1, 0], count: 0 }],
        [{ query: [1, 0], minimumScore: Number.NaN }],
    ])("throws for a search of %o", (search) => {
        expect(() => sample().search(search)).toThrow(RangeError);
    });

    it("throws for an unusable vector", () => {
        expect(() => sample().add({ id: "a", vector: [1] })).toThrow(
            new RangeError(
                "createVectorIndex: vectors must have the same length, received 2 and 1",
            ),
        );
        expect(() =>
            sample().add({ id: "a", vector: [1, Number.POSITIVE_INFINITY] }),
        ).toThrow(RangeError);
    });

    it("finds every stored copy at a minimumScore of 1", () => {
        for (const vector of randomVectors(384, 200, 7)) {
            const index = createVectorIndex();
            index.add({ id: "a", vector });
            expect(index.search({ query: vector, minimumScore: 1 })).toEqual([
                { id: "a", score: 1 },
            ]);
        }
    });

    it("says so when the index is too large for one string", () => {
        const index = createVectorIndex();
        index.add({ id: "a", vector: [1, 0] });
        const stringify = vi.spyOn(JSON, "stringify").mockImplementation(() => {
            throw new RangeError("Invalid string length");
        });
        try {
            expect(() => index.toJson()).toThrow(
                "createVectorIndex: index must fit in one string to be saved, received 1 vectors",
            );
        } finally {
            stringify.mockRestore();
        }
    });
});
