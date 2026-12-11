import { describe, expect, it } from "vitest";
import { getBestItem } from "./get-best-item.js";

describe("getBestItem", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(
            getBestItem({
                array: [],
                isBetter: () => true,
            }),
        ).toBeUndefined();
        expect(getBestItem(undefined as never)).toBeUndefined();
    });

    it("walks left to right and keeps the first champion", () => {
        const values = Object.freeze(["aa", "b", "ccc", "dd"]);
        expect(
            getBestItem({
                array: values,
                isBetter: (candidate, champion) =>
                    candidate.length > champion.length,
            }),
        ).toBe("ccc");
        expect(values).toEqual(["aa", "b", "ccc", "dd"]);
        expect(
            getBestItem({
                array: ["a", "b"],
                isBetter: () => false,
            }),
        ).toBe("a");
    });

    it("throws when isBetter is not a function", () => {
        expect(() =>
            getBestItem({ array: [1], isBetter: "no" as never }),
        ).toThrow(TypeError);
    });
});

describe("getBestItem with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getBestItem(input as never)).toBeUndefined();
    });
});

describe("getBestItem with a non-array array", () => {
    it.each([
        { scenario: "a string", array: "abc" },
        { scenario: "undefined", array: undefined },
        { scenario: "an array-like object", array: { length: 1, 0: 1 } },
    ])("returns undefined for $scenario", ({ array }) => {
        expect(
            getBestItem({
                array,
                predicate: () => true,
                isBetter: () => true,
            } as never),
        ).toBeUndefined();
    });
});

describe("getBestItem option order", () => {
    it("checks isBetter before the array", () => {
        expect(() =>
            getBestItem({ array: null, isBetter: 5 } as never),
        ).toThrow(TypeError);
    });
});
