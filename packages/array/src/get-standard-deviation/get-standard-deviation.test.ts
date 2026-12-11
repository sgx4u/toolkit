import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getStandardDeviation } from "./get-standard-deviation.js";
import { getVariance } from "../get-variance/get-variance.js";

describe("getStandardDeviation", () => {
    it("returns undefined when the variance is undefined", () => {
        expect(getStandardDeviation({ array: [] })).toBeUndefined();
        expect(
            getStandardDeviation({ array: [1], sample: true }),
        ).toBeUndefined();
        expect(getStandardDeviation(null as never)).toBeUndefined();
    });

    it("returns the square root of the variance", () => {
        const values = Object.freeze([1, 2, 3]);
        expect(getStandardDeviation({ array: values })).toBe(1);
        expect(
            getStandardDeviation({ array: values, sample: false }),
        ).toBeCloseTo(Math.sqrt(2 / 3));
        expect(getStandardDeviation({ array: [4] })).toBeUndefined();
        expect(getStandardDeviation({ array: [4], sample: false })).toBe(0);
        expect(values).toEqual([1, 2, 3]);
    });

    it("throws when an item is not a finite number", () => {
        expect(() => getStandardDeviation({ array: [1, "2"] })).toThrow(
            TypeError,
        );
        expect(() =>
            getStandardDeviation({ array: [1], sample: "yes" as never }),
        ).toThrow(TypeError);
    });

    it("reads each number through by", () => {
        expect(
            getStandardDeviation({ array: [{ n: 1 }, { n: 3 }], by: "n" }),
        ).toBe(Math.SQRT2);
    });

    it("is the square root of getVariance for every sample mode", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer(), { maxLength: 20 }),
                fc.boolean(),
                (values, sample) => {
                    const variance = getVariance({ array: values, sample });
                    const deviation = getStandardDeviation({
                        array: values,
                        sample,
                    });
                    if (variance === undefined) {
                        expect(deviation).toBeUndefined();
                        return;
                    }

                    expect(deviation).toBeCloseTo(Math.sqrt(variance));
                },
            ),
            { numRuns: 25, seed: 1 },
        );
    });

    it("accepts a bare array", () => {
        expect(getStandardDeviation([1, 2, 3])).toEqual(1);
        expect(getStandardDeviation([1, 2, 3])).toEqual(
            getStandardDeviation({ array: [1, 2, 3] }),
        );
        expect(getStandardDeviation([])).toBeUndefined();
    });

    it("names itself when sample is not a boolean", () => {
        expect(() =>
            getStandardDeviation({ array: [1, 2], sample: "yes" as never }),
        ).toThrow(/^getStandardDeviation: /);
    });

    it("stays finite when the squared deviations overflow", () => {
        expect(getStandardDeviation([1e160, -1e160])).toBeCloseTo(
            Math.SQRT2 * 1e160,
            -146,
        );
        expect(
            getStandardDeviation({
                array: [{ v: 1e155 }, { v: -1e155 }],
                by: "v",
                sample: false,
            }),
        ).toBe(1e155);
        expect(
            getStandardDeviation({ array: [1.7e308, -1.7e308], sample: false }),
        ).toBe(1.7e308);
        // value - mean itself overflows for the first item here.
        expect(
            getStandardDeviation({
                array: [1.7e308, -1.7e308, -1.7e308],
                sample: false,
            }),
        ).toBeCloseTo(Math.sqrt(8 / 9) * 1.7e308, -294);
    });

    it("stays above 0 when the squared deviations underflow", () => {
        expect(getStandardDeviation([1e-170, 3e-170])).toBeCloseTo(
            Math.SQRT2 * 1e-170,
            184,
        );
        // The population result for [0, 5e-324] is 2.5e-324, a tie that
        // rounds to 0, so these inputs avoid the halfway point.
        expect(getStandardDeviation([0, 5e-324])).toBe(5e-324);
        expect(
            getStandardDeviation({ array: [0, 1e-323], sample: false }),
        ).toBe(5e-324);
    });

    it("matches the plain formula for ordinary values", () => {
        expect(
            getStandardDeviation({
                array: [2, 4, 4, 4, 5, 5, 7, 9],
                sample: false,
            }),
        ).toBe(2);
    });
});

describe("getStandardDeviation of a constant array", () => {
    it("returns exactly 0", () => {
        expect(Object.is(getStandardDeviation([0.1, 0.1, 0.1]), 0)).toBe(true);
    });
});

describe("getStandardDeviation of offset data that takes the scaled path", () => {
    // Each expected value is the exact result for the six double values below,
    // computed with BigInt rational arithmetic (exact mean, exact squared
    // distances) and rounded to the nearest double.
    it("tiny distances, population", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e-200 + index * 1e-216,
        );
        const sample = false;
        const result = getStandardDeviation({ array, sample }) as number;
        expect(
            Math.abs(result - 1.6034971663182838e-216) /
                1.6034971663182838e-216,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });

    it("tiny distances, sample", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e-200 + index * 1e-216,
        );
        const sample = true;
        const result = getStandardDeviation({ array, sample }) as number;
        expect(
            Math.abs(result - 1.7565431377762742e-216) /
                1.7565431377762742e-216,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });

    it("huge distances, population", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e200 + index * 1e185,
        );
        const sample = false;
        const result = getStandardDeviation({ array, sample }) as number;
        expect(
            Math.abs(result - 1.700821474120017e185) / 1.700821474120017e185,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });

    it("huge distances, sample", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e200 + index * 1e185,
        );
        const sample = true;
        const result = getStandardDeviation({ array, sample }) as number;
        expect(
            Math.abs(result - 1.863156575329445e185) / 1.863156575329445e185,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });
});

describe("getStandardDeviation option order", () => {
    it("checks by and sample before the array", () => {
        expect(() =>
            getStandardDeviation({ array: null, by: {} } as never),
        ).toThrow(TypeError);
        expect(() =>
            getStandardDeviation({ array: null, sample: "yes" } as never),
        ).toThrow(TypeError);
    });
});

describe("getStandardDeviation with values near Number.MAX_VALUE", () => {
    it("stays finite where the variance overflows", () => {
        expect(
            getStandardDeviation({
                array: [Number.MAX_VALUE, -Number.MAX_VALUE],
                sample: false,
            }),
        ).toBe(Number.MAX_VALUE);
    });
});
