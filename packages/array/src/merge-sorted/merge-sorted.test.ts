import { describe, expect, it } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { mergeSorted } from "./merge-sorted.js";

describe("mergeSorted", () => {
    it("merges two sorted arrays", () => {
        expect(mergeSorted({ first: [1, 3, 5], second: [2, 4, 6] })).toEqual([
            1, 2, 3, 4, 5, 6,
        ]);
    });

    it("appends what is left of the longer array", () => {
        expect(mergeSorted({ first: [1, 2], second: [3, 4, 5] })).toEqual([
            1, 2, 3, 4, 5,
        ]);
        expect(mergeSorted({ first: [4, 5, 6], second: [1] })).toEqual([
            1, 4, 5, 6,
        ]);
    });

    it("returns a copy of the other array when one is empty", () => {
        const first = [1, 2];
        const merged = mergeSorted({ first, second: [] });

        expect(merged).toEqual([1, 2]);
        expect(merged).not.toBe(first);
        expect(mergeSorted({ first: [], second: [3] })).toEqual([3]);
        expect(mergeSorted({ first: [], second: [] })).toEqual([]);
    });

    it("takes the item of first on a tie", () => {
        const first = [
            { id: 1, from: "first" },
            { id: 2, from: "first" },
        ];
        const second = [
            { id: 1, from: "second" },
            { id: 2, from: "second" },
        ];

        expect(
            mergeSorted({ first, second, by: "id" }).map((item) => item.from),
        ).toEqual(["first", "second", "first", "second"]);
    });

    it("merges descending arrays", () => {
        expect(
            mergeSorted({
                first: [5, 3, 1],
                second: [4, 2],
                direction: "descending",
            }),
        ).toEqual([5, 4, 3, 2, 1]);
    });

    it("merges by a property key or a function", () => {
        const first = [{ n: 1 }, { n: 4 }];
        const second = [{ n: 2 }];

        expect(mergeSorted({ first, second, by: "n" })).toEqual([
            { n: 1 },
            { n: 2 },
            { n: 4 },
        ]);
        expect(mergeSorted({ first, second, by: (item) => item.n })).toEqual([
            { n: 1 },
            { n: 2 },
            { n: 4 },
        ]);
    });

    it("calls a key function once per item, with index 0 and a one-item array", () => {
        const calls: unknown[][] = [];
        mergeSorted({
            first: [1, 3],
            second: [2],
            by: (item, index, array) => {
                calls.push([item, index, [...array]]);
                return item;
            },
        });

        expect(calls).toEqual([
            [1, 0, [1]],
            [3, 0, [3]],
            [2, 0, [2]],
        ]);
    });

    it("places null, undefined and NaN last by default and first with nulls first", () => {
        expect(
            mergeSorted({ first: [1, null], second: [2, undefined] }),
        ).toEqual([1, 2, null, undefined]);
        expect(
            mergeSorted({
                first: [null, 1],
                second: [undefined, 2],
                nulls: "first",
            }),
        ).toEqual([null, undefined, 1, 2]);
    });

    it("compares text with locale, numeric and sensitivity", () => {
        expect(
            mergeSorted({ first: ["a", "z"], second: ["ä"], locale: "sv" }),
        ).toEqual(["a", "z", "ä"]);
        expect(
            mergeSorted({
                first: ["a2", "a10"],
                second: ["a3"],
                locale: "en-US",
                numeric: true,
            }),
        ).toEqual(["a2", "a3", "a10"]);
        expect(
            mergeSorted({
                first: ["B"],
                second: ["a", "b"],
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toEqual(["a", "B", "b"]);
    });

    it("gives the same result as sorting the concatenation with sortBy", () => {
        const first = [1, 4, 4, 9];
        const second = [0, 4, 7];

        expect(mergeSorted({ first, second })).toEqual(
            sortBy({ array: [...first, ...second], keys: [(n) => n] }),
        );
    });

    it("does not mutate the inputs", () => {
        const first = Object.freeze([1, 3]);
        const second = Object.freeze([2]);

        expect(mergeSorted({ first, second })).toEqual([1, 2, 3]);
        expect(first).toEqual([1, 3]);
        expect(second).toEqual([2]);
    });

    it("throws RangeError for an invalid locale, even for empty arrays", () => {
        expect(() =>
            mergeSorted({ first: [], second: [], locale: "not a locale" }),
        ).toThrow(RangeError);
    });
});
