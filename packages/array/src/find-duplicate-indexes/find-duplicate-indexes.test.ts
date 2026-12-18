import { describe, expect, it } from "vitest";
import { findDuplicateIndexes } from "./find-duplicate-indexes.js";

describe("findDuplicateIndexes", () => {
    it("returns every index of each repeated value, ascending", () => {
        expect(findDuplicateIndexes([1, 2, 1, 3, 2])).toEqual([0, 1, 2, 4]);
    });

    it("accepts the arguments object", () => {
        expect(findDuplicateIndexes({ array: ["a", "b", "a"] })).toEqual([
            0, 2,
        ]);
    });

    it("includes all indexes of a value that repeats more than twice", () => {
        expect(findDuplicateIndexes([7, 1, 7, 7])).toEqual([0, 2, 3]);
    });

    it("returns [] for an empty array or one without repeats", () => {
        expect(findDuplicateIndexes([])).toEqual([]);
        expect(findDuplicateIndexes([1, 2, 3])).toEqual([]);
    });

    it("uses a property key in by", () => {
        expect(
            findDuplicateIndexes({
                array: [{ id: 1 }, { id: 2 }, { id: 1 }],
                by: "id",
            }),
        ).toEqual([0, 2]);
    });

    it("uses a function in by and passes the index and the array", () => {
        const array = [1, 2, 3, 4];
        const seen: [number, readonly number[]][] = [];
        const result = findDuplicateIndexes({
            array,
            by: (item, index, source) => {
                seen.push([index, source]);
                return item % 2;
            },
        });

        expect(result).toEqual([0, 1, 2, 3]);
        expect(seen).toEqual([
            [0, array],
            [1, array],
            [2, array],
            [3, array],
        ]);
    });

    it("uses equals when by is omitted", () => {
        expect(
            findDuplicateIndexes({
                array: ["a", "b", "A", "c"],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual([0, 2]);
    });

    it("lets by win when both by and equals are given", () => {
        expect(
            findDuplicateIndexes({
                array: [{ id: 1 }, { id: 1 }],
                by: "id",
                equals: () => false,
            }),
        ).toEqual([0, 1]);
    });

    it("gives equals the item at the lower index as left", () => {
        expect(
            findDuplicateIndexes({
                array: [1, 5, 10, 50],
                equals: ({ left, right }) => right === left * 10,
            }),
        ).toEqual([0, 1, 2, 3]);
    });

    it("does not mutate the input", () => {
        const array = [1, 1];
        findDuplicateIndexes(array);

        expect(array).toEqual([1, 1]);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const array = Array.from({ length: 200_000 }, (_, index) => index);

        expect(findDuplicateIndexes({ array })).toEqual([]);
    });
});
