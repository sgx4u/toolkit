import { describe, expect, it } from "vitest";
import { sampleItems } from "./sample-items.js";

const numbers = [1, 2, 3, 4, 5, 6, 7, 8];

/** Returns a random source that replays `values` in order. */
function scripted(values: number[]): () => number {
    let next = 0;

    return () => values[next++] as number;
}

describe("sampleItems", () => {
    it("gives exact results for a fixed seed", () => {
        expect(sampleItems({ array: numbers, count: 3, seed: 1 })).toEqual([
            8, 7, 2,
        ]);
        expect(sampleItems({ array: numbers, count: 3, seed: 2 })).toEqual([
            8, 6, 1,
        ]);
    });

    it("returns every item in random order when count equals the length", () => {
        const result = sampleItems({ array: numbers, count: 8, seed: 1 });

        expect(result).toEqual([8, 7, 2, 5, 1, 6, 3, 4]);
        expect([...result].sort()).toEqual(numbers);
    });

    it("follows scripted random values", () => {
        expect(
            sampleItems({
                array: [1, 2, 3, 4],
                count: 2,
                random: scripted([0, 0.999]),
            }),
        ).toEqual([1, 4]);
    });

    it("lets the seed win over random", () => {
        expect(
            sampleItems({ array: numbers, count: 3, seed: 1, random: () => 0 }),
        ).toEqual([8, 7, 2]);
    });

    it("returns distinct items drawn from the array for many seeds", () => {
        for (let seed = 0; seed < 50; seed += 1) {
            const result = sampleItems({ array: numbers, count: 4, seed });

            expect(result).toHaveLength(4);
            expect(new Set(result).size).toBe(4);
            for (const item of result) expect(numbers).toContain(item);
        }
    });

    it("returns an empty array for count 0 and for an empty array", () => {
        expect(sampleItems({ array: numbers, count: 0 })).toEqual([]);
        expect(sampleItems({ array: [], count: 0 })).toEqual([]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3, 4];
        const result = sampleItems({ array, count: 4, seed: 3 });

        expect(array).toEqual([1, 2, 3, 4]);
        expect(result).not.toBe(array);
    });

    it("returns every item in random order when count is above the length", () => {
        const result = sampleItems({ array: numbers, count: 100, seed: 1 });

        expect(result).toEqual([8, 7, 2, 5, 1, 6, 3, 4]);
        expect([...result].sort()).toEqual(numbers);
        expect(sampleItems({ array: [], count: 1 })).toEqual([]);
    });

    it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for count %s",
        (count) => {
            expect(() => sampleItems({ array: [1, 2], count })).toThrow(
                new RangeError(
                    `sampleItems: count must be a non-negative integer, received ${count}`,
                ),
            );
        },
    );
});
