import { describe, expect, it } from "vitest";
import { getCombinations } from "./get-combinations.js";

describe("getCombinations", () => {
    it("returns combinations in lexicographic index order", () => {
        expect(getCombinations({ array: [1, 2, 3], size: 2 })).toEqual([
            [1, 2],
            [1, 3],
            [2, 3],
        ]);
        expect(
            getCombinations({ array: ["a", "b", "c", "d"], size: 3 }),
        ).toEqual([
            ["a", "b", "c"],
            ["a", "b", "d"],
            ["a", "c", "d"],
            ["b", "c", "d"],
        ]);
    });

    it("returns one item per combination for size 1", () => {
        expect(getCombinations({ array: [1, 2], size: 1 })).toEqual([[1], [2]]);
    });

    it("returns one combination of everything for size equal to the length", () => {
        expect(getCombinations({ array: [1, 2, 3], size: 3 })).toEqual([
            [1, 2, 3],
        ]);
    });

    it("returns one empty combination for size 0", () => {
        expect(getCombinations({ array: [1, 2], size: 0 })).toEqual([[]]);
        expect(getCombinations({ array: [], size: 0 })).toEqual([[]]);
    });

    it("returns no combinations when size is above the length", () => {
        expect(getCombinations({ array: [1, 2], size: 3 })).toEqual([]);
        expect(getCombinations({ array: [], size: 1 })).toEqual([]);
        expect(getCombinations({ array: [1], size: 1e15 })).toEqual([]);
    });

    it("keeps duplicate values at different indexes", () => {
        expect(getCombinations({ array: [1, 1, 2], size: 2 })).toEqual([
            [1, 1],
            [1, 2],
            [1, 2],
        ]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2, 3];
        const combinations = getCombinations({ array, size: 3 });

        expect(array).toEqual([1, 2, 3]);
        expect(combinations[0]).not.toBe(array);
    });

    it("builds exactly the limit of combinations", () => {
        const array = Array.from({ length: 1_000_000 }, (_, index) => index);
        const combinations = getCombinations({ array, size: 1 });

        expect(combinations).toHaveLength(1_000_000);
        expect(combinations[999_999]).toEqual([999_999]);
    });

    it("throws just past the limit, before building anything", () => {
        const array = Array.from({ length: 1415 }, (_, index) => index);

        expect(
            getCombinations({ array: array.slice(0, 1414), size: 2 }),
        ).toHaveLength(998_991);
        expect(() => getCombinations({ array, size: 2 })).toThrow(RangeError);
        expect(() =>
            getCombinations({
                array: Array.from({ length: 1_000_001 }),
                size: 1,
            }),
        ).toThrow(RangeError);
    });

    it("throws for a huge count that overflows to Infinity", () => {
        const array = Array.from({ length: 5000 }, (_, index) => index);

        expect(() => getCombinations({ array, size: 2500 })).toThrow(
            RangeError,
        );
    });

    it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for size %s",
        (size) => {
            expect(() => getCombinations({ array: [1, 2], size })).toThrow(
                new RangeError(
                    `getCombinations: size must be a non-negative integer, received ${size}`,
                ),
            );
        },
    );
});
