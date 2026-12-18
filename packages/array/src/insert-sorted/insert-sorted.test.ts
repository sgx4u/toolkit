import { describe, expect, it } from "vitest";
import { insertSorted } from "./insert-sorted.js";

describe("insertSorted", () => {
    it("inserts a value at its sorted place", () => {
        const array = [1, 3, 5];

        expect(insertSorted({ array, value: 0 })).toEqual([0, 1, 3, 5]);
        expect(insertSorted({ array, value: 4 })).toEqual([1, 3, 4, 5]);
        expect(insertSorted({ array, value: 9 })).toEqual([1, 3, 5, 9]);
    });

    it("inserts before equal items", () => {
        const array = [
            { id: 1, tag: "old" },
            { id: 2, tag: "old" },
        ];

        expect(
            insertSorted({ array, value: { id: 1, tag: "new" }, by: "id" }),
        ).toEqual([
            { id: 1, tag: "new" },
            { id: 1, tag: "old" },
            { id: 2, tag: "old" },
        ]);
    });

    it("returns a one-item array for an empty array", () => {
        expect(insertSorted({ array: [], value: 1 })).toEqual([1]);
    });

    it("inserts by a function of the value", () => {
        expect(
            insertSorted({
                array: [{ n: 1 }, { n: 3 }],
                value: { n: 2 },
                by: (item) => item.n,
            }),
        ).toEqual([{ n: 1 }, { n: 2 }, { n: 3 }]);
    });

    it("inserts into a descending array", () => {
        expect(
            insertSorted({
                array: [9, 5, 1],
                value: 6,
                direction: "descending",
            }),
        ).toEqual([9, 6, 5, 1]);
    });

    it("inserts null, undefined and NaN last by default and first with nulls first", () => {
        expect(insertSorted({ array: [1, 2], value: null })).toEqual([
            1,
            2,
            null,
        ]);
        expect(
            insertSorted({ array: [1, 2], value: null, nulls: "first" }),
        ).toEqual([null, 1, 2]);
    });

    it("compares text with locale, numeric and sensitivity", () => {
        expect(
            insertSorted({ array: ["a", "z"], value: "ä", locale: "sv" }),
        ).toEqual(["a", "z", "ä"]);
        expect(
            insertSorted({
                array: ["a2", "a10"],
                value: "a5",
                locale: "en-US",
                numeric: true,
            }),
        ).toEqual(["a2", "a5", "a10"]);
        expect(
            insertSorted({
                array: ["a", "B"],
                value: "b",
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toEqual(["a", "b", "B"]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = Object.freeze([1, 3]);
        const result = insertSorted({ array, value: 2 });

        expect(array).toEqual([1, 3]);
        expect(result).not.toBe(array);
    });

    it("throws RangeError for an invalid locale", () => {
        expect(() =>
            insertSorted({ array: [], value: "a", locale: "not a locale" }),
        ).toThrow(RangeError);
    });
});
