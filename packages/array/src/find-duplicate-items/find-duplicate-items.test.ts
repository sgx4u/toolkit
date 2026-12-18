import { describe, expect, it } from "vitest";
import { findDuplicateItems } from "./find-duplicate-items.js";

describe("findDuplicateItems", () => {
    it("returns the first occurrence of each repeated value", () => {
        expect(findDuplicateItems([1, 2, 1, 3, 2])).toEqual([1, 2]);
    });

    it("accepts the arguments object", () => {
        expect(findDuplicateItems({ array: [1, 1] })).toEqual([1]);
    });

    it("reports a value once however often it repeats", () => {
        expect(findDuplicateItems(["a", "a", "a", "a"])).toEqual(["a"]);
    });

    it("keeps the order of the first occurrences", () => {
        expect(findDuplicateItems([3, 1, 2, 2, 1, 3])).toEqual([3, 1, 2]);
    });

    it("returns [] for an empty array or one without repeats", () => {
        expect(findDuplicateItems([])).toEqual([]);
        expect(findDuplicateItems([1, 2, 3])).toEqual([]);
    });

    it("compares objects by identity by default", () => {
        const shared = { id: 1 };

        expect(findDuplicateItems([shared, { id: 1 }, shared])).toEqual([
            shared,
        ]);
    });

    it("uses a property key in by and returns the first item", () => {
        const first = { id: 1, name: "a" };
        const result = findDuplicateItems({
            array: [first, { id: 2 }, { id: 1, name: "b" }],
            by: "id",
        });

        expect(result).toHaveLength(1);
        expect(result[0]).toBe(first);
    });

    it("uses a function in by", () => {
        expect(
            findDuplicateItems({
                array: [1, 2, 3, 4, 6],
                by: (item) => item % 2,
            }),
        ).toEqual([1, 2]);
    });

    it("uses equals when by is omitted", () => {
        expect(
            findDuplicateItems({
                array: ["a", "b", "A", "B", "c"],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual(["a", "b"]);
    });

    it("lets by win when both by and equals are given", () => {
        expect(
            findDuplicateItems({
                array: [{ id: 1 }, { id: 1 }],
                by: "id",
                equals: () => false,
            }),
        ).toEqual([{ id: 1 }]);
    });

    it("gives equals the item at the lower index as left", () => {
        expect(
            findDuplicateItems({
                array: [1, 5, 10, 50],
                equals: ({ left, right }) => right === left * 10,
            }),
        ).toEqual([1, 5]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 1];
        const result = findDuplicateItems(array);

        expect(array).toEqual([1, 1]);
        expect(result).not.toBe(array);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const array = Array.from({ length: 200_000 }, (_, index) => index);

        expect(findDuplicateItems({ array })).toEqual([]);
    });
});
