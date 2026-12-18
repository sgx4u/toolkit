import { describe, expect, it } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { binarySearch } from "./binary-search.js";

describe("binarySearch", () => {
    it("finds the index of a value", () => {
        const array = [1, 3, 5, 7, 9];

        expect(binarySearch({ array, value: 1 })).toBe(0);
        expect(binarySearch({ array, value: 5 })).toBe(2);
        expect(binarySearch({ array, value: 9 })).toBe(4);
    });

    it("returns the lowest index among duplicates", () => {
        expect(binarySearch({ array: [1, 2, 2, 2, 3], value: 2 })).toBe(1);
        expect(binarySearch({ array: [2, 2], value: 2 })).toBe(0);
    });

    it("returns undefined for a missing value, below, between and above the items", () => {
        const array = [2, 4, 6];

        expect(binarySearch({ array, value: 1 })).toBeUndefined();
        expect(binarySearch({ array, value: 5 })).toBeUndefined();
        expect(binarySearch({ array, value: 7 })).toBeUndefined();
    });

    it("returns undefined for an empty array", () => {
        expect(binarySearch({ array: [], value: 1 })).toBeUndefined();
    });

    it("searches by a property key or a function of the value", () => {
        const array = [{ id: 1 }, { id: 3 }, { id: 5 }];

        expect(binarySearch({ array, value: { id: 3 }, by: "id" })).toBe(1);
        expect(
            binarySearch({ array, value: { id: 5 }, by: (item) => item.id }),
        ).toBe(2);
        expect(
            binarySearch({ array, value: { id: 4 }, by: "id" }),
        ).toBeUndefined();
    });

    it("searches a descending array", () => {
        expect(
            binarySearch({
                array: [9, 7, 5, 3],
                value: 5,
                direction: "descending",
            }),
        ).toBe(2);
        expect(
            binarySearch({
                array: [9, 7, 5, 3],
                value: 6,
                direction: "descending",
            }),
        ).toBeUndefined();
    });

    it("finds null, undefined and NaN among the keys that sort last or first", () => {
        expect(
            binarySearch({ array: [1, 2, Number.NaN], value: Number.NaN }),
        ).toBe(2);
        expect(binarySearch({ array: [1, 2, null], value: null })).toBe(2);
        expect(
            binarySearch({ array: [null, 1, 2], value: 2, nulls: "first" }),
        ).toBe(2);
        expect(
            binarySearch({
                array: [null, undefined, 1],
                value: undefined,
                nulls: "first",
            }),
        ).toBe(0);
    });

    it("compares text with locale, numeric and sensitivity", () => {
        expect(
            binarySearch({ array: ["a", "z", "ä"], value: "ä", locale: "sv" }),
        ).toBe(2);
        expect(
            binarySearch({
                array: ["a2", "a10"],
                value: "a10",
                locale: "en-US",
                numeric: true,
            }),
        ).toBe(1);
        expect(
            binarySearch({
                array: ["a", "b", "c"],
                value: "B",
                locale: "en-US",
            }),
        ).toBeUndefined();
        expect(
            binarySearch({
                array: ["a", "b", "c"],
                value: "B",
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toBe(1);
    });

    it("finds a date by its time", () => {
        const array = [new Date(2020, 0, 1), new Date(2021, 0, 1)];

        expect(binarySearch({ array, value: new Date(2021, 0, 1) })).toBe(1);
    });

    it("finds items in what sortBy returned with the same options", () => {
        const options = {
            numeric: true,
            locale: "en-US",
            nulls: "first" as const,
        };
        const array = sortBy({
            array: ["a10", "a2", null, "a1"],
            keys: [(s) => s],
            ...options,
        });

        expect(binarySearch({ array, value: "a2", ...options })).toBe(2);
        expect(binarySearch({ array, value: null, ...options })).toBe(0);
    });

    it("does not mutate the array", () => {
        const array = Object.freeze([1, 2, 3]);

        expect(binarySearch({ array, value: 2 })).toBe(1);
        expect(array).toEqual([1, 2, 3]);
    });

    it("throws RangeError for an invalid locale", () => {
        expect(() =>
            binarySearch({ array: [], value: "a", locale: "not a locale" }),
        ).toThrow(RangeError);
    });
});
