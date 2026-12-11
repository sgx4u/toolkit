import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getMean } from "./get-mean.js";
import { getSum } from "../get-sum/get-sum.js";

describe("getMean", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getMean({ array: [] })).toBeUndefined();
        expect(getMean(null as never)).toBeUndefined();
    });

    it("returns the arithmetic mean", () => {
        const values = Object.freeze([1, 2, 3, 4]);
        expect(getMean({ array: values })).toBe(2.5);
        expect(getMean({ array: [{ n: 2 }, { n: 4 }], by: "n" })).toBe(3);
        expect(values).toEqual([1, 2, 3, 4]);
    });

    it("throws when an item is not a finite number", () => {
        expect(() => getMean({ array: [1, Number.NaN] })).toThrow(TypeError);
    });

    it("times the length equals the sum", () => {
        fc.assert(
            fc.property(fc.array(fc.integer(), { maxLength: 20 }), (values) => {
                const mean = getMean({ array: values });
                const sum = getSum({ array: values });
                if (values.length === 0) {
                    expect(mean).toBeUndefined();
                    expect(sum).toBe(0);
                    return;
                }

                expect(mean).toBeDefined();
                expect((mean ?? 0) * values.length).toBeCloseTo(sum ?? 0);
            }),
            { numRuns: 25, seed: 1 },
        );
    });
});

describe("getMean with a non-array array", () => {
    it.each([
        { scenario: "a string", array: "abc" },
        { scenario: "undefined", array: undefined },
        { scenario: "an array-like object", array: { length: 1, 0: 1 } },
    ])("returns undefined for $scenario", ({ array }) => {
        expect(
            getMean({
                array,
                predicate: () => true,
                isBetter: () => true,
            } as never),
        ).toBeUndefined();
    });
});

describe("getMean error messages", () => {
    it("names a symbol item in the type error", () => {
        expect(() => getMean({ array: [Symbol("odd")] })).toThrow(
            "Symbol(odd)",
        );
    });

    it("stays finite when the running sum overflows but the mean does not", () => {
        expect(getMean({ array: [1e308, 1e308, -1e308] })).toBeCloseTo(
            1e308 / 3,
            -295,
        );
        expect(getMean({ array: [1.7e308, 1.7e308] })).toBe(1.7e308);
    });

    it("accepts a bare array", () => {
        expect(getMean([1, 2, 3])).toEqual(2);
        expect(getMean([1, 2, 3])).toEqual(getMean({ array: [1, 2, 3] }));
        expect(getMean([])).toBeUndefined();
    });
});

describe("getMean option order", () => {
    it("checks by before the array", () => {
        expect(() => getMean({ array: null, by: {} } as never)).toThrow(
            TypeError,
        );
    });
});

describe("getMean with values near Number.MAX_VALUE", () => {
    it("stays finite where the plain sum overflows", () => {
        expect(getMean({ array: [Number.MAX_VALUE, Number.MAX_VALUE] })).toBe(
            Number.MAX_VALUE,
        );
    });
});

describe("getMean with three values at Number.MAX_VALUE", () => {
    it("keeps the mean between the items when the scaled sum rounds up", () => {
        expect(
            getMean({
                array: [Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE],
            }),
        ).toBe(Number.MAX_VALUE);
        expect(
            getMean({
                array: [
                    -Number.MAX_VALUE,
                    -Number.MAX_VALUE,
                    -Number.MAX_VALUE,
                ],
            }),
        ).toBe(-Number.MAX_VALUE);
    });
});
