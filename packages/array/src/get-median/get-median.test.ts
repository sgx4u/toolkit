import { describe, expect, it } from "vitest";
import { getMedian } from "./get-median.js";

describe("getMedian", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getMedian({ array: [] })).toBeUndefined();
        expect(getMedian(undefined as never)).toBeUndefined();
    });

    it("returns the middle number, or the mean of the two central numbers", () => {
        const values = Object.freeze([3, 1, 2]);
        expect(getMedian({ array: values })).toBe(2);
        expect(getMedian({ array: [1, 2, 3, 4] })).toBe(2.5);
        expect(getMedian({ array: [{ n: 4 }, { n: 1 }], by: "n" })).toBe(2.5);
        expect(values).toEqual([3, 1, 2]);
    });

    it("throws when an item is not a finite number", () => {
        expect(() => getMedian({ array: [1, "2"] })).toThrow(TypeError);
    });
});

describe("getMedian with a non-array array", () => {
    it.each([
        { scenario: "a string", array: "abc" },
        { scenario: "undefined", array: undefined },
        { scenario: "an array-like object", array: { length: 1, 0: 1 } },
    ])("returns undefined for $scenario", ({ array }) => {
        expect(
            getMedian({
                array,
                predicate: () => true,
                isBetter: () => true,
            } as never),
        ).toBeUndefined();
    });

    it("averages the two middle values without overflowing", () => {
        expect(getMedian({ array: [1e308, 1.5e308] })).toBe(1.25e308);
        expect(getMedian({ array: [-1e308, -1.5e308] })).toBe(-1.25e308);
        expect(getMedian({ array: [-1.7e308, 1.7e308] })).toBe(0);
        expect(getMedian({ array: [5e-324, 5e-324] })).toBe(5e-324);
    });

    it("accepts a bare array", () => {
        expect(getMedian([1, 2, 3])).toEqual(2);
        expect(getMedian([1, 2, 3])).toEqual(getMedian({ array: [1, 2, 3] }));
        expect(getMedian([])).toBeUndefined();
    });
});

describe("getMedian option order", () => {
    it("checks by before the array", () => {
        expect(() => getMedian({ array: null, by: {} } as never)).toThrow(
            TypeError,
        );
    });
});

describe("getMedian with values near Number.MAX_VALUE", () => {
    it("averages the middle pair without overflowing", () => {
        expect(getMedian({ array: [Number.MAX_VALUE, Number.MAX_VALUE] })).toBe(
            Number.MAX_VALUE,
        );
    });
});
