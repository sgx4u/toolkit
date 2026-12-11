import { describe, expect, it } from "vitest";
import { getVariance } from "./get-variance.js";

describe("getVariance", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getVariance({ array: [] })).toBeUndefined();
        expect(getVariance(undefined as never)).toBeUndefined();
    });

    it("uses the sample variance unless sample is false, as @sgx4u/number does", () => {
        const values = Object.freeze([1, 2, 3]);
        expect(getVariance({ array: values })).toBe(1);
        expect(getVariance({ array: values, sample: false })).toBeCloseTo(
            2 / 3,
        );
        expect(getVariance({ array: [5] })).toBeUndefined();
        expect(getVariance({ array: [5], sample: false })).toBe(0);
        expect(values).toEqual([1, 2, 3]);
    });

    it("throws when sample is not a boolean or an item is not numeric", () => {
        expect(() =>
            getVariance({ array: [1], sample: "yes" as never }),
        ).toThrow(TypeError);
        expect(() => getVariance({ array: [1, "2"] })).toThrow(TypeError);
    });
});

describe("getVariance with a non-array array", () => {
    it.each([
        { scenario: "a string", array: "abc" },
        { scenario: "undefined", array: undefined },
        { scenario: "an array-like object", array: { length: 1, 0: 1 } },
    ])("returns undefined for $scenario", ({ array }) => {
        expect(
            getVariance({
                array,
                predicate: () => true,
                isBetter: () => true,
            } as never),
        ).toBeUndefined();
    });
});

describe("getVariance by iteratee", () => {
    it("reads each number through by", () => {
        expect(getVariance({ array: [{ n: 1 }, { n: 3 }], by: "n" })).toBe(2);
    });

    it("throws a type error when by is not an iteratee", () => {
        expect(() => getVariance({ array: [1], by: 5 as never })).toThrow(
            TypeError,
        );
    });

    it("measures spread around a mean whose running sum overflows", () => {
        expect(getVariance({ array: [1e308, 1e308] })).toBe(0);
    });

    it("accepts a bare array", () => {
        expect(getVariance([1, 2, 3])).toEqual(1);
        expect(getVariance([1, 2, 3])).toEqual(
            getVariance({ array: [1, 2, 3] }),
        );
        expect(getVariance([])).toBeUndefined();
    });

    it("returns Infinity or 0 only when the variance itself cannot be represented", () => {
        expect(getVariance([1e160, -1e160])).toBe(Number.POSITIVE_INFINITY);
        expect(getVariance([1e-170, 3e-170])).toBe(0);
        expect(getVariance({ array: [1e150, -1e150], sample: false })).toBe(
            1e150 * 1e150,
        );
    });
});
