import { describe, expect, it } from "vitest";
import { getRanks } from "./get-ranks.js";

describe("getRanks", () => {
    it("ranks numbers from smallest to largest, 1-based, in input order", () => {
        expect(getRanks([30, 10, 20])).toEqual([3, 1, 2]);
    });

    it("accepts an arguments object", () => {
        expect(getRanks({ array: [30, 10, 20] })).toEqual([3, 1, 2]);
    });

    it("gives tied items the minimum rank by default", () => {
        expect(getRanks([10, 20, 20, 30])).toEqual([1, 2, 2, 4]);
    });

    it("gives tied items a dense rank", () => {
        expect(getRanks({ array: [10, 20, 20, 30], ties: "dense" })).toEqual([
            1, 2, 2, 3,
        ]);
    });

    it("gives tied items the average rank", () => {
        expect(getRanks({ array: [10, 20, 20, 30], ties: "average" })).toEqual([
            1, 2.5, 2.5, 4,
        ]);
        expect(
            getRanks({ array: [10, 20, 20, 20, 30], ties: "average" }),
        ).toEqual([1, 3, 3, 3, 5]);
    });

    it("ranks descending so the largest item is rank 1", () => {
        expect(
            getRanks({ array: [10, 20, 20, 30], direction: "descending" }),
        ).toEqual([4, 2, 2, 1]);
    });

    it("ranks by a property key", () => {
        const array = [
            { name: "Cy", age: 30 },
            { name: "Ann", age: 25 },
            { name: "Bo", age: 30 },
        ];

        expect(getRanks({ array, by: "age" })).toEqual([2, 1, 2]);
    });

    it("ranks by a function key and passes the item, index and array", () => {
        const array = [5, 4, 6];
        const calls: unknown[][] = [];
        const ranks = getRanks({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return item;
            },
        });

        expect(ranks).toEqual([2, 1, 3]);
        expect(calls).toEqual([
            [5, 0, array],
            [4, 1, array],
            [6, 2, array],
        ]);
    });

    it("puts null keys last by default, and first with nulls first", () => {
        expect(getRanks([2, null, 1])).toEqual([2, 3, 1]);
        expect(getRanks({ array: [2, null, 1], nulls: "first" })).toEqual([
            3, 1, 2,
        ]);
    });

    it("compares number-like text as numbers when numeric is true", () => {
        expect(
            getRanks({
                array: ["item10", "item2", "item1"],
                locale: "en-US",
                numeric: true,
            }),
        ).toEqual([3, 2, 1]);
    });

    it("ties text that the collator treats as equal", () => {
        expect(
            getRanks({
                array: ["a", "A", "b"],
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toEqual([1, 1, 3]);
    });

    it("returns an empty array for an empty input", () => {
        expect(getRanks([])).toEqual([]);
        expect(getRanks({ array: [] })).toEqual([]);
    });

    it("gives a one-item array the rank 1", () => {
        expect(getRanks([7])).toEqual([1]);
    });

    it("gives every item rank 1 when every key ties", () => {
        expect(getRanks([4, 4, 4])).toEqual([1, 1, 1]);
        expect(getRanks({ array: [4, 4, 4], ties: "dense" })).toEqual([
            1, 1, 1,
        ]);
        expect(getRanks({ array: [4, 4, 4], ties: "average" })).toEqual([
            2, 2, 2,
        ]);
    });

    it("ranks a long array", () => {
        const array = Array.from(
            { length: 20_000 },
            (_, index) => 20_000 - index,
        );

        expect(getRanks(array)[0]).toBe(20_000);
        expect(getRanks(array)[19_999]).toBe(1);
    });

    it("does not mutate the input", () => {
        const array = Object.freeze([3, 1, 2]);

        expect(getRanks(array)).toEqual([3, 1, 2]);
        expect(array).toEqual([3, 1, 2]);
    });

    it("throws RangeError for an invalid locale, even for an empty array", () => {
        expect(() => getRanks({ array: [], locale: "not a locale" })).toThrow(
            RangeError,
        );
    });
});
