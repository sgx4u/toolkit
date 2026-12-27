import { describe, expect, it } from "vitest";
import type { SortKeyType } from "../types/sort.type.js";
import { sortBy } from "./sort-by.js";

const people = [
    { name: "Cy", age: 30 },
    { name: "Ann", age: 25 },
    { name: "Bo", age: 30 },
    { name: "Di", age: 25 },
];

describe("sortBy", () => {
    it("sorts by a property key, ascending by default", () => {
        expect(
            sortBy({ array: [3, 1, 2].map((id) => ({ id })), keys: ["id"] }),
        ).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    });

    it("sorts by a function key and passes the item, index and array", () => {
        const array = [5, 4, 6];
        const calls: unknown[][] = [];
        const sorted = sortBy({
            array,
            keys: [
                (item, index, source) => {
                    calls.push([item, index, source]);
                    return item;
                },
            ],
        });

        expect(sorted).toEqual([4, 5, 6]);
        expect(calls).toEqual([
            [5, 0, array],
            [4, 1, array],
            [6, 2, array],
        ]);
    });

    it("sorts descending", () => {
        expect(
            sortBy({
                array: [2, 3, 1],
                keys: [(n) => n],
                direction: "descending",
            }),
        ).toEqual([3, 2, 1]);
    });

    it("lets a later key break a tie and keeps ties in input order", () => {
        expect(
            sortBy({ array: people, keys: ["age"] }).map((p) => p.name),
        ).toEqual(["Ann", "Di", "Cy", "Bo"]);
        expect(
            sortBy({ array: people, keys: ["age", "name"] }).map((p) => p.name),
        ).toEqual(["Ann", "Di", "Bo", "Cy"]);
    });

    it("keeps ties in input order for a descending sort too", () => {
        expect(
            sortBy({
                array: people,
                keys: ["age"],
                direction: "descending",
            }).map((p) => p.name),
        ).toEqual(["Cy", "Bo", "Ann", "Di"]);
    });

    it("lets a key object override the call-level options for that key", () => {
        const sorted = sortBy({
            array: people,
            keys: [{ by: "age", direction: "descending" }, "name"],
        });

        expect(sorted.map((p) => p.name)).toEqual(["Bo", "Cy", "Ann", "Di"]);
        expect(
            sortBy({
                array: people,
                keys: ["age", { by: "name" }],
                direction: "descending",
            }).map((p) => p.name),
        ).toEqual(["Cy", "Bo", "Di", "Ann"]);
    });

    it("puts null, undefined and NaN keys last by default, in both directions", () => {
        const array = [3, null, 1, undefined, Number.NaN, 2];
        const ascending = sortBy({ array, keys: [(n) => n] });
        const descending = sortBy({
            array,
            keys: [(n) => n],
            direction: "descending",
        });

        expect(ascending.slice(0, 3)).toEqual([1, 2, 3]);
        expect(ascending.slice(3)).toEqual([null, undefined, Number.NaN]);
        expect(descending.slice(0, 3)).toEqual([3, 2, 1]);
        expect(descending.slice(3)).toEqual([null, undefined, Number.NaN]);
    });

    it("puts those keys first with nulls first, in both directions", () => {
        const array = [3, null, 1, undefined, 2];
        expect(sortBy({ array, keys: [(n) => n], nulls: "first" })).toEqual([
            null,
            undefined,
            1,
            2,
            3,
        ]);
        expect(
            sortBy({
                array,
                keys: [(n) => n],
                nulls: "first",
                direction: "descending",
            }),
        ).toEqual([null, undefined, 3, 2, 1]);
    });

    it("treats an invalid date like a missing key", () => {
        const invalid = new Date(Number.NaN);
        const early = new Date(2020, 0, 1);
        const late = new Date(2021, 0, 1);

        expect(
            sortBy({ array: [invalid, late, early], keys: [(d) => d] }),
        ).toEqual([early, late, invalid]);
    });

    it("compares numbers by value, not as text", () => {
        expect(sortBy({ array: [10, 9, 100, 1], keys: [(n) => n] })).toEqual([
            1, 9, 10, 100,
        ]);
    });

    it("compares bigints and numbers together by value", () => {
        expect(sortBy({ array: [3n, 1, 2n, 2.5], keys: [(n) => n] })).toEqual([
            1,
            2n,
            2.5,
            3n,
        ]);
    });

    it("compares dates by time and booleans false before true", () => {
        const early = new Date(2020, 0, 1);
        const late = new Date(2021, 0, 1);

        expect(sortBy({ array: [late, early], keys: [(d) => d] })).toEqual([
            early,
            late,
        ]);
        expect(sortBy({ array: [true, false], keys: [(b) => b] })).toEqual([
            false,
            true,
        ]);
    });

    it("orders mixed kinds as numbers, dates, booleans, then text", () => {
        const date = new Date(2020, 0, 1);

        expect(
            sortBy({ array: ["a", true, date, 5], keys: [(x) => x] }),
        ).toEqual([5, date, true, "a"]);
        expect(
            sortBy({
                array: ["a", true, date, 5],
                keys: [(x) => x],
                direction: "descending",
            }),
        ).toEqual(["a", true, date, 5]);
    });

    it("compares text with the collator of the locale", () => {
        const array = ["z", "ä", "a"];

        expect(sortBy({ array, keys: [(s) => s], locale: "en-US" })).toEqual([
            "a",
            "ä",
            "z",
        ]);
        expect(sortBy({ array, keys: [(s) => s], locale: "sv" })).toEqual([
            "a",
            "z",
            "ä",
        ]);
        expect(
            sortBy({ array, keys: [(s) => s], locale: ["sv", "en"] }),
        ).toEqual(["a", "z", "ä"]);
    });

    it("compares number-like parts as numbers when numeric is true", () => {
        const array = ["item10", "item2", "item1"];

        expect(sortBy({ array, keys: [(s) => s], locale: "en-US" })).toEqual([
            "item1",
            "item10",
            "item2",
        ]);
        expect(
            sortBy({ array, keys: [(s) => s], locale: "en-US", numeric: true }),
        ).toEqual(["item1", "item2", "item10"]);
        expect(
            sortBy({
                array,
                keys: [{ by: (s) => s, numeric: true }],
                locale: "en-US",
            }),
        ).toEqual(["item1", "item2", "item10"]);
    });

    it("ignores case under base sensitivity, so those items tie", () => {
        const array = ["b", "A", "a", "B"];

        expect(
            sortBy({
                array,
                keys: [(s) => s],
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toEqual(["A", "a", "b", "B"]);
        expect(
            sortBy({
                array,
                keys: [(s) => s],
                locale: "en-US",
                sensitivity: "case",
            }),
        ).toEqual(["a", "A", "b", "B"]);
        expect(
            sortBy({
                array: ["é", "e"],
                keys: [(s) => s],
                locale: "en-US",
                sensitivity: "accent",
            }),
        ).toEqual(["e", "é"]);
        expect(
            sortBy({
                array: ["é", "e"],
                keys: [(s) => s],
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toEqual(["é", "e"]);
    });

    it("returns a copy in the original order for no keys", () => {
        const array = [3, 1, 2];
        const sorted = sortBy({ array, keys: [] });

        expect(sorted).toEqual([3, 1, 2]);
        expect(sorted).not.toBe(array);
    });

    it("returns an empty array for an empty array", () => {
        expect(sortBy({ array: [], keys: ["id"] })).toEqual([]);
    });

    it("reads each key once per item", () => {
        let reads = 0;
        sortBy({
            array: [4, 3, 2, 1],
            keys: [
                (n) => {
                    reads += 1;
                    return n;
                },
            ],
        });

        expect(reads).toBe(4);
    });

    it("does not mutate the input", () => {
        const array = Object.freeze([3, 1, 2]);

        expect(sortBy({ array, keys: [(n) => n] })).toEqual([1, 2, 3]);
        expect(array).toEqual([3, 1, 2]);
    });

    it("throws RangeError for an invalid locale, even for an empty array", () => {
        expect(() =>
            sortBy({ array: [], keys: ["id"], locale: "not a locale" }),
        ).toThrow(RangeError);
    });

    it("lets numeric and sensitivity win over locale extensions", () => {
        const array = ["item10", "item2"];
        const sorted = ["item2", "item10"];

        expect(
            sortBy({
                array,
                keys: [(item) => item],
                locale: "en-u-kn-false",
                numeric: true,
            }),
        ).toEqual(sorted);
        expect(
            sortBy({
                array,
                keys: [(item) => item],
                locale: "en-u-kn-true",
                numeric: false,
            }),
        ).toEqual(array);
        expect(
            sortBy({
                array: ["a", "A"],
                keys: [(item) => item],
                locale: "en-u-ks-level1",
                sensitivity: "variant",
            }),
        ).toEqual(["a", "A"]);
    });

    it("uses the option of the call for a key option that is undefined", () => {
        const array = [1, 3, 2, null];

        expect(
            sortBy({
                array,
                keys: [
                    // Valid in a project without `exactOptionalPropertyTypes`.
                    {
                        by: (item: number | null) => item,
                        direction: undefined,
                        nulls: undefined,
                    } as unknown as SortKeyType<number | null>,
                ],
                direction: "descending",
                nulls: "first",
            }),
        ).toEqual([null, 3, 2, 1]);
    });
});
