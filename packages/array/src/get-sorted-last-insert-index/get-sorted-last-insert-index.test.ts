import { describe, expect, it } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { getSortedLastInsertIndex } from "./get-sorted-last-insert-index.js";

describe("getSortedLastInsertIndex", () => {
    it("returns the index that keeps the array sorted", () => {
        const array = [1, 3, 5];

        expect(getSortedLastInsertIndex({ array, value: 0 })).toBe(0);
        expect(getSortedLastInsertIndex({ array, value: 2 })).toBe(1);
        expect(getSortedLastInsertIndex({ array, value: 4 })).toBe(2);
        expect(getSortedLastInsertIndex({ array, value: 6 })).toBe(3);
    });

    it("returns the index after equal items", () => {
        expect(
            getSortedLastInsertIndex({ array: [1, 2, 2, 2, 3], value: 2 }),
        ).toBe(4);
        expect(getSortedLastInsertIndex({ array: [2, 2], value: 2 })).toBe(2);
    });

    it("returns 0 for an empty array", () => {
        expect(getSortedLastInsertIndex({ array: [], value: 1 })).toBe(0);
    });

    it("places by a property key or a function of the value", () => {
        const array = [{ id: 1 }, { id: 3 }, { id: 3 }];

        expect(
            getSortedLastInsertIndex({ array, value: { id: 3 }, by: "id" }),
        ).toBe(3);
        expect(
            getSortedLastInsertIndex({
                array,
                value: { id: 1 },
                by: (item) => item.id,
            }),
        ).toBe(1);
    });

    it("places in a descending array", () => {
        expect(
            getSortedLastInsertIndex({
                array: [9, 5, 5, 3],
                value: 5,
                direction: "descending",
            }),
        ).toBe(3);
    });

    it("places null, undefined and NaN with the nulls option", () => {
        expect(
            getSortedLastInsertIndex({ array: [1, 2, null], value: undefined }),
        ).toBe(3);
        expect(
            getSortedLastInsertIndex({
                array: [null, 1, 2],
                value: Number.NaN,
                nulls: "first",
            }),
        ).toBe(1);
    });

    it("compares text with locale, numeric and sensitivity", () => {
        expect(
            getSortedLastInsertIndex({
                array: ["a", "z"],
                value: "ä",
                locale: "sv",
            }),
        ).toBe(2);
        expect(
            getSortedLastInsertIndex({
                array: ["a2", "a10"],
                value: "a5",
                locale: "en-US",
                numeric: true,
            }),
        ).toBe(1);
        expect(
            getSortedLastInsertIndex({
                array: ["a", "B", "b", "c"],
                value: "b",
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toBe(3);
    });

    it("is one past the last index that sortBy puts equal keys at", () => {
        const array = sortBy({ array: [2, 1, 2, 3], keys: [(n) => n] });

        expect(getSortedLastInsertIndex({ array, value: 2 })).toBe(3);
    });

    it("does not mutate the array", () => {
        const array = [1, 3];

        expect(getSortedLastInsertIndex({ array, value: 3 })).toBe(2);
        expect(array).toEqual([1, 3]);
    });

    it("throws RangeError for an invalid locale", () => {
        expect(() =>
            getSortedLastInsertIndex({
                array: [],
                value: "a",
                locale: "not a locale",
            }),
        ).toThrow(RangeError);
    });
});
