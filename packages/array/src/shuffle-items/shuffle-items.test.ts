import { describe, expect, it } from "vitest";
import { shuffleItems } from "./shuffle-items.js";

const numbers = [1, 2, 3, 4, 5, 6];

describe("shuffleItems", () => {
    it("gives exact results for a fixed seed", () => {
        expect(shuffleItems({ array: numbers, seed: 1 })).toEqual([
            1, 3, 2, 5, 4, 6,
        ]);
        expect(shuffleItems({ array: numbers, seed: 2 })).toEqual([
            2, 1, 5, 4, 3, 6,
        ]);
    });

    it("gives the same order for the same seed", () => {
        expect(shuffleItems({ array: numbers, seed: 9 })).toEqual(
            shuffleItems({ array: numbers, seed: 9 }),
        );
    });

    it("returns a permutation of the input for many seeds", () => {
        for (let seed = 0; seed < 50; seed += 1) {
            const result = shuffleItems({ array: numbers, seed });

            expect([...result].sort()).toEqual(numbers);
        }
    });

    it("follows scripted random values", () => {
        expect(shuffleItems({ array: [1, 2, 3, 4], random: () => 0 })).toEqual([
            2, 3, 4, 1,
        ]);
        expect(
            shuffleItems({ array: [1, 2, 3, 4], random: () => 0.999 }),
        ).toEqual([1, 2, 3, 4]);
    });

    it("lets the seed win over random", () => {
        expect(
            shuffleItems({ array: numbers, seed: 1, random: () => 0 }),
        ).toEqual([1, 3, 2, 5, 4, 6]);
    });

    it("accepts a bare array", () => {
        const result = shuffleItems(numbers);

        expect([...result].sort()).toEqual(numbers);
    });

    it("keeps duplicates", () => {
        const result = shuffleItems({ array: [1, 1, 2], seed: 3 });

        expect([...result].sort()).toEqual([1, 1, 2]);
    });

    it("returns an empty array and a one-item array unchanged", () => {
        expect(shuffleItems({ array: [], seed: 1 })).toEqual([]);
        expect(shuffleItems({ array: ["a"], seed: 1 })).toEqual(["a"]);
    });

    it("returns a new array for an empty array and a one-item array", () => {
        const empty: string[] = [];
        const single = ["a"];

        expect(shuffleItems(empty)).not.toBe(empty);
        expect(shuffleItems({ array: single, seed: 1 })).not.toBe(single);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3, 4];
        const result = shuffleItems({ array, seed: 5 });

        expect(array).toEqual([1, 2, 3, 4]);
        expect(result).not.toBe(array);
    });
});
