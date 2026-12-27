import { describe, expect, it } from "vitest";
import { chunk } from "./chunk.js";

describe("chunk", () => {
    it("splits into groups of size, with the remainder last", () => {
        expect(chunk({ array: [1, 2, 3, 4, 5], size: 2 })).toEqual([
            [1, 2],
            [3, 4],
            [5],
        ]);
    });

    it("returns full groups when the length is a multiple of size", () => {
        expect(chunk({ array: ["a", "b", "c", "d"], size: 2 })).toEqual([
            ["a", "b"],
            ["c", "d"],
        ]);
    });

    it("returns one group when size is at least the length", () => {
        expect(chunk({ array: [1, 2, 3], size: 3 })).toEqual([[1, 2, 3]]);
        expect(chunk({ array: [1, 2, 3], size: 10 })).toEqual([[1, 2, 3]]);
    });

    it("returns one group per item for size 1", () => {
        expect(chunk({ array: [1, 2], size: 1 })).toEqual([[1], [2]]);
    });

    it("returns no groups for an empty array", () => {
        expect(chunk({ array: [], size: 2 })).toEqual([]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2, 3];
        const groups = chunk({ array, size: 3 });

        expect(array).toEqual([1, 2, 3]);
        expect(groups[0]).not.toBe(array);
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for size %s",
        (size) => {
            expect(() => chunk({ array: [1, 2], size })).toThrow(
                new RangeError(
                    `chunk: size must be a positive integer, received ${size}`,
                ),
            );
        },
    );
});
