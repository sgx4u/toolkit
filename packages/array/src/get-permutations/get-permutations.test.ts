import { describe, expect, it } from "vitest";
import { getPermutations } from "./get-permutations.js";

describe("getPermutations", () => {
    it("returns every ordering in lexicographic index order", () => {
        expect(getPermutations([1, 2, 3])).toEqual([
            [1, 2, 3],
            [1, 3, 2],
            [2, 1, 3],
            [2, 3, 1],
            [3, 1, 2],
            [3, 2, 1],
        ]);
    });

    it("accepts an arguments object with the default size", () => {
        expect(getPermutations({ array: [1, 2] })).toEqual([
            [1, 2],
            [2, 1],
        ]);
    });

    it("returns arrangements of size items", () => {
        expect(getPermutations({ array: [1, 2, 3], size: 2 })).toEqual([
            [1, 2],
            [1, 3],
            [2, 1],
            [2, 3],
            [3, 1],
            [3, 2],
        ]);
        expect(getPermutations({ array: [1, 2], size: 1 })).toEqual([[1], [2]]);
    });

    it("returns one empty permutation for size 0 or an empty array", () => {
        expect(getPermutations({ array: [1, 2], size: 0 })).toEqual([[]]);
        expect(getPermutations([])).toEqual([[]]);
    });

    it("returns no permutations when size is above the length", () => {
        expect(getPermutations({ array: [1, 2], size: 3 })).toEqual([]);
    });

    it("keeps duplicate values at different indexes", () => {
        expect(getPermutations([1, 1])).toEqual([
            [1, 1],
            [1, 1],
        ]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2];
        const permutations = getPermutations(array);

        expect(array).toEqual([1, 2]);
        expect(permutations[0]).not.toBe(array);
        expect(permutations[0]).not.toBe(permutations[1]);
    });

    it("builds exactly the limit of permutations", () => {
        const array = Array.from({ length: 1_000_000 }, (_, index) => index);
        const permutations = getPermutations({ array, size: 1 });

        expect(permutations).toHaveLength(1_000_000);
    });

    it("builds the largest full-length array within the limit", () => {
        const array = Array.from({ length: 9 }, (_, index) => index);

        expect(getPermutations(array)).toHaveLength(362_880);
    });

    it("throws just past the limit, before building anything", () => {
        const array = Array.from({ length: 10 }, (_, index) => index);

        expect(() => getPermutations(array)).toThrow(RangeError);
        expect(() =>
            getPermutations({
                array: Array.from({ length: 1_000_001 }),
                size: 1,
            }),
        ).toThrow(RangeError);
        expect(() =>
            getPermutations({
                array: Array.from({ length: 5000 }),
                size: 4000,
            }),
        ).toThrow(
            "getPermutations: the call would create more than 1000000 items",
        );
    });

    it.each([-1, 1.5])("throws RangeError for size %s", (size) => {
        expect(() => getPermutations({ array: [1, 2], size })).toThrow(
            new RangeError(
                `getPermutations: size must be a non-negative integer, received ${size}`,
            ),
        );
    });
});
