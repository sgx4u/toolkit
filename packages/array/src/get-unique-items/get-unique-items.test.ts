import { describe, expect, it } from "vitest";
import { getUniqueItems } from "./get-unique-items.js";

describe("getUniqueItems", () => {
    it("keeps the first occurrence by default", () => {
        expect(getUniqueItems([1, 2, 1, 3, 2])).toEqual([1, 2, 3]);
        expect(getUniqueItems({ array: [1, 2, 1] })).toEqual([1, 2]);
    });

    it("keeps the first occurrence when keep is first", () => {
        expect(getUniqueItems({ array: [1, 2, 1], keep: "first" })).toEqual([
            1, 2,
        ]);
    });

    it("keeps the last occurrence, at its own position, when keep is last", () => {
        expect(getUniqueItems({ array: [1, 2, 1], keep: "last" })).toEqual([
            2, 1,
        ]);
        expect(
            getUniqueItems({ array: ["a", "b", "a", "c", "b"], keep: "last" }),
        ).toEqual(["a", "c", "b"]);
    });

    it("compares with SameValueZero by default", () => {
        expect(getUniqueItems([Number.NaN, Number.NaN, 0, -0])).toEqual([
            Number.NaN,
            0,
        ]);
        expect(getUniqueItems([1, "1"])).toEqual([1, "1"]);
    });

    it("keeps equal objects that are different references", () => {
        const first = { id: 1 };

        expect(getUniqueItems([first, { id: 1 }, first])).toHaveLength(2);
    });

    it("uses a custom equals with the earlier item as left when keeping first", () => {
        const pairs: [string, string][] = [];
        const result = getUniqueItems({
            array: ["a", "A", "b", "B"],
            equals: ({ left, right }) => {
                pairs.push([left, right]);
                return left.toLowerCase() === right.toLowerCase();
            },
        });

        expect(result).toEqual(["a", "b"]);
        expect(pairs).toContainEqual(["a", "A"]);
        expect(pairs).not.toContainEqual(["A", "a"]);
    });

    it("uses a custom equals with the earlier item as left when keeping last", () => {
        const pairs: [string, string][] = [];
        const result = getUniqueItems({
            array: ["a", "A", "b"],
            keep: "last",
            equals: ({ left, right }) => {
                pairs.push([left, right]);
                return left.toLowerCase() === right.toLowerCase();
            },
        });

        expect(result).toEqual(["A", "b"]);
        expect(pairs).toContainEqual(["a", "A"]);
        expect(pairs).not.toContainEqual(["A", "a"]);
    });

    it("returns an empty array for an empty array", () => {
        expect(getUniqueItems([])).toEqual([]);
        expect(getUniqueItems({ array: [], keep: "last" })).toEqual([]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 1];
        const result = getUniqueItems({ array, keep: "last" });

        expect(array).toEqual([1, 1]);
        expect(result).not.toBe(array);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const array = Array.from({ length: 200_000 }, (_, index) => index);

        expect(getUniqueItems(array)).toHaveLength(200_000);
    });
});
