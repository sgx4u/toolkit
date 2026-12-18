import { describe, expect, it } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { getSortedInsertIndex } from "./get-sorted-insert-index.js";

describe("getSortedInsertIndex", () => {
    it("returns the index that keeps the array sorted", () => {
        const array = [1, 3, 5];

        expect(getSortedInsertIndex({ array, value: 0 })).toBe(0);
        expect(getSortedInsertIndex({ array, value: 2 })).toBe(1);
        expect(getSortedInsertIndex({ array, value: 4 })).toBe(2);
        expect(getSortedInsertIndex({ array, value: 6 })).toBe(3);
    });

    it("returns the index before equal items", () => {
        expect(getSortedInsertIndex({ array: [1, 2, 2, 2, 3], value: 2 })).toBe(
            1,
        );
        expect(getSortedInsertIndex({ array: [2, 2], value: 2 })).toBe(0);
    });

    it("returns 0 for an empty array", () => {
        expect(getSortedInsertIndex({ array: [], value: 1 })).toBe(0);
    });

    it("places by a property key or a function of the value", () => {
        const array = [{ id: 1 }, { id: 3 }];

        expect(
            getSortedInsertIndex({ array, value: { id: 2 }, by: "id" }),
        ).toBe(1);
        expect(
            getSortedInsertIndex({
                array,
                value: { id: 9 },
                by: (item) => item.id,
            }),
        ).toBe(2);
    });

    it("places in a descending array", () => {
        expect(
            getSortedInsertIndex({
                array: [9, 7, 3],
                value: 5,
                direction: "descending",
            }),
        ).toBe(2);
    });

    it("places null, undefined and NaN with the nulls option", () => {
        expect(getSortedInsertIndex({ array: [1, 2], value: null })).toBe(2);
        expect(
            getSortedInsertIndex({ array: [1, 2, null], value: undefined }),
        ).toBe(2);
        expect(
            getSortedInsertIndex({
                array: [null, 1, 2],
                value: Number.NaN,
                nulls: "first",
            }),
        ).toBe(0);
        expect(
            getSortedInsertIndex({
                array: [null, 1, 2],
                value: 5,
                nulls: "first",
            }),
        ).toBe(3);
    });

    it("compares text with locale, numeric and sensitivity", () => {
        expect(
            getSortedInsertIndex({
                array: ["a", "z"],
                value: "ä",
                locale: "sv",
            }),
        ).toBe(2);
        expect(
            getSortedInsertIndex({
                array: ["a", "z"],
                value: "ä",
                locale: "en-US",
            }),
        ).toBe(1);
        expect(
            getSortedInsertIndex({
                array: ["a2", "a10"],
                value: "a5",
                locale: "en-US",
                numeric: true,
            }),
        ).toBe(1);
        expect(
            getSortedInsertIndex({
                array: ["a", "B", "b"],
                value: "b",
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toBe(1);
    });

    it("agrees with sortBy about where an item belongs", () => {
        const options = { locale: "en-US", numeric: true };
        const array = ["a1", "a10", "a2"];
        const sorted = sortBy({ array, keys: [(s) => s], ...options });
        const index = getSortedInsertIndex({
            array: sorted,
            value: "a5",
            ...options,
        });

        expect([
            ...sorted.slice(0, index),
            "a5",
            ...sorted.slice(index),
        ]).toEqual(
            sortBy({ array: [...array, "a5"], keys: [(s) => s], ...options }),
        );
    });

    it("does not mutate the array", () => {
        const array = [1, 3];

        expect(getSortedInsertIndex({ array, value: 2 })).toBe(1);
        expect(array).toEqual([1, 3]);
    });

    it("throws RangeError for an invalid locale", () => {
        expect(() =>
            getSortedInsertIndex({
                array: [],
                value: "a",
                locale: "not a locale",
            }),
        ).toThrow(RangeError);
    });
});
