import { describe, expect, it } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { isSorted } from "./is-sorted.js";

describe("isSorted", () => {
    it("is true for an ascending array and false for an unsorted one", () => {
        expect(isSorted([1, 2, 3])).toBe(true);
        expect(isSorted([1, 3, 2])).toBe(false);
        expect(isSorted([2, 1])).toBe(false);
    });

    it("counts equal neighbours as sorted", () => {
        expect(isSorted([1, 2, 2, 3])).toBe(true);
        expect(isSorted([5, 5, 5])).toBe(true);
    });

    it("is true for an empty array and a one-item array, and calls no key function", () => {
        let calls = 0;
        /** Counts how often it is called, as a key function. */
        const by = (item: number): number => {
            calls += 1;
            return item;
        };

        expect(isSorted([])).toBe(true);
        expect(isSorted([7])).toBe(true);
        expect(isSorted({ array: [], keys: [by] })).toBe(true);
        expect(isSorted({ array: [7], keys: [by] })).toBe(true);
        expect(calls).toBe(0);
    });

    it("checks the direction", () => {
        expect(isSorted({ array: [3, 2, 1], direction: "descending" })).toBe(
            true,
        );
        expect(isSorted({ array: [1, 2, 3], direction: "descending" })).toBe(
            false,
        );
    });

    it("checks by keys, with later keys breaking ties", () => {
        const array = [
            { age: 1, name: "a" },
            { age: 1, name: "b" },
            { age: 2, name: "a" },
        ];

        expect(isSorted({ array, keys: ["age", "name"] })).toBe(true);
        expect(
            isSorted({
                array,
                keys: ["age", { by: "name", direction: "descending" }],
            }),
        ).toBe(false);
        expect(isSorted({ array: [...array].reverse(), keys: ["age"] })).toBe(
            false,
        );
    });

    it("reads each key once per item with the item, index and array", () => {
        const array = [1, 2, 3];
        const calls: unknown[][] = [];
        isSorted({
            array,
            keys: [
                (item, index, source) => {
                    calls.push([item, index, source]);
                    return item;
                },
            ],
        });

        expect(calls).toEqual([
            [1, 0, array],
            [2, 1, array],
            [3, 2, array],
        ]);
    });

    it("places null, undefined and NaN last by default and first with nulls first", () => {
        expect(isSorted([1, 2, null, undefined, Number.NaN])).toBe(true);
        expect(isSorted([null, 1, 2])).toBe(false);
        expect(
            isSorted({ array: [null, undefined, 1, 2], nulls: "first" }),
        ).toBe(true);
        expect(isSorted({ array: [1, null], nulls: "first" })).toBe(false);
        expect(isSorted({ array: [3, 2, null], direction: "descending" })).toBe(
            true,
        );
    });

    it("compares text with locale, numeric and sensitivity", () => {
        expect(isSorted({ array: ["a", "z", "ä"], locale: "sv" })).toBe(true);
        expect(isSorted({ array: ["a", "z", "ä"], locale: "en-US" })).toBe(
            false,
        );
        expect(
            isSorted({ array: ["a2", "a10"], locale: "en-US", numeric: true }),
        ).toBe(true);
        expect(isSorted({ array: ["a2", "a10"], locale: "en-US" })).toBe(false);
        expect(
            isSorted({
                array: ["A", "a"],
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toBe(true);
        expect(isSorted({ array: ["a", "A"], locale: "en-US" })).toBe(true);
        expect(isSorted({ array: ["A", "a"], locale: "en-US" })).toBe(false);
    });

    it("is true for what sortBy returns with the same options", () => {
        const options = {
            array: ["b", "B", "a", null, "10", "9"],
            keys: [(s: string | null) => s],
            numeric: true,
            nulls: "first" as const,
        };

        expect(
            isSorted({
                array: sortBy(options),
                keys: options.keys,
                numeric: true,
                nulls: "first",
            }),
        ).toBe(true);
    });

    it("does not mutate the input", () => {
        const array = Object.freeze([3, 1]);

        expect(isSorted(array)).toBe(false);
        expect(array).toEqual([3, 1]);
    });

    it("throws RangeError for an invalid locale, even for an empty array", () => {
        expect(() => isSorted({ array: [], locale: "not a locale" })).toThrow(
            RangeError,
        );
    });
});
