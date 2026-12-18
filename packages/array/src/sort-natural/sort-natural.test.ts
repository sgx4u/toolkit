import { describe, expect, it } from "vitest";
import { sortNatural } from "./sort-natural.js";

describe("sortNatural", () => {
    it("sorts number-like parts as numbers when given the bare array", () => {
        expect(sortNatural(["item10", "item2", "item1"])).toEqual([
            "item1",
            "item2",
            "item10",
        ]);
    });

    it("sorts the items themselves when given an arguments object", () => {
        expect(sortNatural({ array: ["file10", "file9"] })).toEqual([
            "file9",
            "file10",
        ]);
    });

    it("sorts by a property key or a function", () => {
        const array = [{ name: "a10" }, { name: "a2" }];

        expect(sortNatural({ array, by: "name" })).toEqual([
            { name: "a2" },
            { name: "a10" },
        ]);
        expect(sortNatural({ array, by: (item) => item.name })).toEqual([
            { name: "a2" },
            { name: "a10" },
        ]);
    });

    it("sorts descending", () => {
        expect(
            sortNatural({
                array: ["a2", "a10", "a1"],
                direction: "descending",
            }),
        ).toEqual(["a10", "a2", "a1"]);
    });

    it("places null and undefined last by default and first with nulls first", () => {
        const array = ["a2", null, "a1", undefined];

        expect(sortNatural({ array })).toEqual(["a1", "a2", null, undefined]);
        expect(sortNatural({ array, nulls: "first" })).toEqual([
            null,
            undefined,
            "a1",
            "a2",
        ]);
    });

    it("applies locale and sensitivity", () => {
        expect(sortNatural({ array: ["z", "ä", "a"], locale: "sv" })).toEqual([
            "a",
            "z",
            "ä",
        ]);
        expect(
            sortNatural({
                array: ["b", "A", "a"],
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toEqual(["A", "a", "b"]);
    });

    it("keeps equal keys in input order and returns a new array", () => {
        const array = [
            { id: "a01", n: 1 },
            { id: "a1", n: 2 },
        ];
        const sorted = sortNatural({ array, by: "id" });

        expect(sorted.map((item) => item.n)).toEqual([1, 2]);
        expect(sorted).not.toBe(array);
    });

    it("returns an empty array for an empty array", () => {
        expect(sortNatural([])).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = Object.freeze(["a2", "a1"]);

        expect(sortNatural(array)).toEqual(["a1", "a2"]);
        expect(array).toEqual(["a2", "a1"]);
    });

    it("throws RangeError for an invalid locale", () => {
        expect(() =>
            sortNatural({ array: [], locale: "not a locale" }),
        ).toThrow(RangeError);
    });
});
