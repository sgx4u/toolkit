import { describe, expect, it } from "vitest";
import { getUniqueSorted } from "./get-unique-sorted.js";

describe("getUniqueSorted", () => {
    it("drops adjacent duplicates", () => {
        expect(getUniqueSorted([1, 1, 2, 2, 2, 3])).toEqual([1, 2, 3]);
        expect(getUniqueSorted({ array: ["a", "a", "b"] })).toEqual(["a", "b"]);
    });

    it("keeps a repeat that is not adjacent", () => {
        expect(getUniqueSorted([1, 2, 1])).toEqual([1, 2, 1]);
    });

    it("keeps the first of each run when comparing by a key", () => {
        const array = [
            { n: 1, tag: "a" },
            { n: 1, tag: "b" },
            { n: 2, tag: "c" },
        ];

        expect(getUniqueSorted({ array, by: "n" })).toEqual([
            array[0],
            array[2],
        ]);
        expect(getUniqueSorted({ array, by: (item) => item.n })).toEqual([
            array[0],
            array[2],
        ]);
    });

    it("passes the item, index and array to the function", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        getUniqueSorted({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return item;
            },
        });

        expect(calls).toEqual([
            ["a", 0, array],
            ["b", 1, array],
        ]);
    });

    it("compares with SameValueZero", () => {
        expect(getUniqueSorted([Number.NaN, Number.NaN, 0, -0])).toEqual([
            Number.NaN,
            0,
        ]);
    });

    it("returns an empty array for an empty array", () => {
        expect(getUniqueSorted([])).toEqual([]);
    });

    it("keeps a single item", () => {
        expect(getUniqueSorted([5])).toEqual([5]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 1];
        const result = getUniqueSorted(array);

        expect(array).toEqual([1, 1]);
        expect(result).not.toBe(array);
    });
});
