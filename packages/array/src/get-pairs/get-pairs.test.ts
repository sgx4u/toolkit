import { describe, expect, it } from "vitest";
import { getPairs } from "./get-pairs.js";

describe("getPairs", () => {
    it("returns every pair in lexicographic index order", () => {
        expect(getPairs([1, 2, 3])).toEqual([
            [1, 2],
            [1, 3],
            [2, 3],
        ]);
        expect(getPairs(["a", "b", "c", "d"])).toEqual([
            ["a", "b"],
            ["a", "c"],
            ["a", "d"],
            ["b", "c"],
            ["b", "d"],
            ["c", "d"],
        ]);
    });

    it("returns one pair for two items", () => {
        expect(getPairs([1, 2])).toEqual([[1, 2]]);
    });

    it("returns no pairs for fewer than two items", () => {
        expect(getPairs([1])).toEqual([]);
        expect(getPairs([])).toEqual([]);
    });

    it("keeps duplicate values at different indexes", () => {
        expect(getPairs([1, 1, 2])).toEqual([
            [1, 1],
            [1, 2],
            [1, 2],
        ]);
    });

    it("does not mutate the input and returns new tuples", () => {
        const array = [1, 2];
        const pairs = getPairs(array);

        expect(array).toEqual([1, 2]);
        expect(pairs[0]).not.toBe(array);
    });

    it("builds the largest array within the limit", () => {
        const array = Array.from({ length: 1414 }, (_, index) => index);

        expect(getPairs(array)).toHaveLength(998_991);
    });

    it("throws just past the limit, before building anything", () => {
        const array = Array.from({ length: 1415 }, (_, index) => index);

        expect(() => getPairs(array)).toThrow(RangeError);
        expect(() => getPairs(array)).toThrow(
            "getPairs: the call would create more than 1000000 items",
        );
    });
});
