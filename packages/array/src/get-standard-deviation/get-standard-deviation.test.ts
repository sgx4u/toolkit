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
        expect(
            getStandardDeviation({ array: [0, 5e-324], sample: false }),
        ).toBeGreaterThan(0);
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
