import { describe, expect, it } from "vitest";
import { sampleItem } from "./sample-item.js";

const numbers = [1, 2, 3, 4, 5, 6, 7, 8];

describe("sampleItem", () => {
    it("gives exact results for a fixed seed", () => {
        expect(sampleItem({ array: numbers, seed: 1 })).toBe(8);
        expect(sampleItem({ array: numbers, seed: 2 })).toBe(8);
        expect(sampleItem({ array: numbers, seed: 3 })).toBe(6);
    });

    it("picks the item at the scripted random position", () => {
        expect(sampleItem({ array: numbers, random: () => 0 })).toBe(1);
        expect(sampleItem({ array: numbers, random: () => 0.5 })).toBe(5);
        expect(sampleItem({ array: numbers, random: () => 0.999 })).toBe(8);
    });

    it("lets the seed win over random", () => {
        expect(sampleItem({ array: numbers, seed: 1, random: () => 0 })).toBe(
            8,
        );
    });

    it("always returns a member of the array", () => {
        for (let seed = 0; seed < 100; seed += 1) {
            expect(numbers).toContain(sampleItem({ array: numbers, seed }));
        }
    });

    it("accepts a bare array", () => {
        expect(numbers).toContain(sampleItem(numbers));
    });

    it("returns undefined for an empty array", () => {
        expect(sampleItem({ array: [], seed: 1 })).toBeUndefined();
        expect(sampleItem([])).toBeUndefined();
    });

    it("returns the only item of a one-item array", () => {
        expect(sampleItem({ array: ["a"], seed: 4 })).toBe("a");
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        sampleItem({ array, seed: 1 });

        expect(array).toEqual([1, 2, 3]);
    });
});
