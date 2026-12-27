import { describe, expect, it } from "vitest";
import { getJaccardSimilarity } from "./get-jaccard-similarity.js";

describe("getJaccardSimilarity", () => {
    it("returns the intersection size over the union size", () => {
        expect(
            getJaccardSimilarity({ first: [1, 2, 3], second: [2, 3, 4] }),
        ).toBe(0.5);
        expect(getJaccardSimilarity({ first: [1, 2], second: [1, 2] })).toBe(1);
        expect(getJaccardSimilarity({ first: [1, 2], second: [3, 4] })).toBe(0);
    });

    it("counts duplicates once", () => {
        expect(getJaccardSimilarity({ first: [1, 1, 2], second: [2] })).toBe(
            0.5,
        );
        expect(getJaccardSimilarity({ first: [1, 1, 1], second: [1, 1] })).toBe(
            1,
        );
    });

    it("gives 1 for two empty arrays", () => {
        expect(getJaccardSimilarity({ first: [], second: [] })).toBe(1);
    });

    it("gives 0 when only one array is empty", () => {
        expect(getJaccardSimilarity({ first: [], second: [1] })).toBe(0);
        expect(getJaccardSimilarity({ first: [1], second: [] })).toBe(0);
    });

    it("compares items by a property key", () => {
        expect(
            getJaccardSimilarity({
                first: [{ id: 1 }, { id: 2 }],
                second: [{ id: 2 }, { id: 3 }],
                by: "id",
            }),
        ).toBe(1 / 3);
    });

    it("compares items by a function of item, index and array", () => {
        expect(
            getJaccardSimilarity({
                first: [1, 2, 3],
                second: [2, 4],
                by: (item) => item % 2,
            }),
        ).toBe(0.5);
    });

    it("matches a brute-force count of unique items", () => {
        const first = [1, 2, 2, 3, 5, 8, 8];
        const second = [2, 3, 3, 4, 8, 9];

        expect(getJaccardSimilarity({ first, second })).toBe(
            bruteForceJaccard(first, second),
        );
    });

    it("matches a brute-force count when by is a key", () => {
        const first = [{ id: 1 }, { id: 1 }, { id: 2 }, { id: 4 }];
        const second = [{ id: 2 }, { id: 3 }, { id: 4 }, { id: 4 }];

        expect(getJaccardSimilarity({ first, second, by: "id" })).toBe(
            bruteForceJaccard(
                first.map((item) => item.id),
                second.map((item) => item.id),
            ),
        );
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2, 3];
        const second = [3, 2, 1];

        getJaccardSimilarity({ first, second });

        expect(first).toEqual([1, 2, 3]);
        expect(second).toEqual([3, 2, 1]);
    });
});

/** Intersection size over union size, counting each value once. */
function bruteForceJaccard(
    first: readonly number[],
    second: readonly number[],
): number {
    const firstUnique = uniqueValues(first);
    const secondUnique = uniqueValues(second);
    if (firstUnique.length === 0 && secondUnique.length === 0) return 1;

    const intersectionSize = firstUnique.filter((value) =>
        secondUnique.includes(value),
    ).length;
    const unionSize =
        firstUnique.length + secondUnique.length - intersectionSize;

    return intersectionSize / unionSize;
}

/** The values of `array` with later repeats dropped. */
function uniqueValues(array: readonly number[]): number[] {
    return array.filter((value, index) => array.indexOf(value) === index);
}
