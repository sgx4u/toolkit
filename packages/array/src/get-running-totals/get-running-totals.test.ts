import { describe, expect, it } from "vitest";
import { getRunningTotals } from "./get-running-totals.js";

describe("getRunningTotals", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getRunningTotals({ array: [] })).toBeUndefined();
        expect(getRunningTotals(null as never)).toBeUndefined();
    });

    it("returns inclusive prefix sums in a new array", () => {
        const values = Object.freeze([1, 2, 3]);
        const totals = getRunningTotals({ array: values });
        expect(totals).toEqual([1, 3, 6]);
        expect(totals).not.toBe(values);
        expect(
            getRunningTotals({
                array: [{ n: 1 }, { n: 4 }],
                by: "n",
            }),
        ).toEqual([1, 5]);
        expect(values).toEqual([1, 2, 3]);
    });

    it("throws when an item is not a finite number", () => {
        expect(() => getRunningTotals({ array: [1, "2"] })).toThrow(TypeError);
    });
});

describe("getRunningTotals with a non-array array", () => {
    it.each([
        { scenario: "a string", array: "abc" },
        { scenario: "undefined", array: undefined },
        { scenario: "an array-like object", array: { length: 1, 0: 1 } },
    ])("returns undefined for $scenario", ({ array }) => {
        expect(
            getRunningTotals({
                array,
                predicate: () => true,
                isBetter: () => true,
            } as never),
        ).toBeUndefined();
    });

    it("accepts a bare array", () => {
        expect(getRunningTotals([1, 2, 3])).toEqual([1, 3, 6]);
        expect(getRunningTotals([1, 2, 3])).toEqual(
            getRunningTotals({ array: [1, 2, 3] }),
        );
        expect(getRunningTotals([])).toBeUndefined();
    });
});

describe("getRunningTotals option order", () => {
    it("checks by before the array", () => {
        expect(() =>
            getRunningTotals({ array: null, by: {} } as never),
        ).toThrow(TypeError);
    });
});

describe("getRunningTotals overflow", () => {
    it("keeps the totals infinite after one passes Number.MAX_VALUE", () => {
        expect(
            getRunningTotals({
                array: [Number.MAX_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE],
            }),
        ).toEqual([Number.MAX_VALUE, Infinity, Infinity]);
    });
});
