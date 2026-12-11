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
});
