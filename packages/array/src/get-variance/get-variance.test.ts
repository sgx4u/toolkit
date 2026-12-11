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

describe("getVariance with a large offset", () => {
    it("corrects the rounding error of the mean", () => {
        const offset = 2 ** 52;
        const variance = getVariance([
            offset,
            offset + 10,
            offset + 5,
            offset + 3,
        ]) as number;
        expect(Math.abs(variance - 53 / 3)).toBeLessThanOrEqual(
            4 * Number.EPSILON * (53 / 3),
        );
    });

    it("keeps ids near 1e13 accurate over many items", () => {
        const offsets = Array.from(
            { length: 10_000 },
            (_, index) => Math.floor((index * 7919) / 13) % 11,
        );
        const exact = getVariance(offsets) as number;
        const variance = getVariance(
            offsets.map((offset) => 1e13 + offset),
        ) as number;
        expect(Math.abs(variance - exact) / exact).toBeLessThan(1e-9);
    });

    it("returns exactly 0 for a constant array", () => {
        expect(Object.is(getVariance([0.1, 0.1, 0.1]), 0)).toBe(true);
        expect(
            Object.is(
                getVariance({ array: [0.1, 0.1, 0.1], sample: false }),
                0,
            ),
        ).toBe(true);
    });
});

describe("getVariance of offset data that takes the scaled path", () => {
    // Each expected value is the exact result for the six double values below,
    // computed with BigInt rational arithmetic (exact mean, exact squared
    // distances) and rounded to the nearest double.
    it("tiny distances, population", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e-138 + index * 1e-152,
        );
        const sample = false;
        const result = getVariance({ array, sample }) as number;
        expect(
            Math.abs(result - 2.9132706606613244e-304) /
                2.9132706606613244e-304,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });

    it("tiny distances, sample", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e-138 + index * 1e-152,
        );
        const sample = true;
        const result = getVariance({ array, sample }) as number;
        expect(
            Math.abs(result - 3.4959247927935895e-304) /
                3.4959247927935895e-304,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });

    it("huge distances, population", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e168 + index * 5e153,
        );
        const sample = false;
        const result = getVariance({ array, sample }) as number;
        expect(
            Math.abs(result - 7.233881283243162e307) / 7.233881283243162e307,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });

    it("huge distances, sample", () => {
        const array = Array.from(
            { length: 6 },
            (_, index) => 1e168 + index * 5e153,
        );
        const sample = true;
        const result = getVariance({ array, sample }) as number;
        expect(
            Math.abs(result - 8.680657539891795e307) / 8.680657539891795e307,
        ).toBeLessThanOrEqual(4 * Number.EPSILON);
    });
});

describe("getVariance option order", () => {
    it("checks by and sample before the array", () => {
        expect(() => getVariance({ array: null, by: {} } as never)).toThrow(
            TypeError,
        );
        expect(() =>
            getVariance({ array: null, sample: "yes" } as never),
        ).toThrow(TypeError);
    });
});

describe("getVariance overflow", () => {
    it("returns Infinity when the variance passes Number.MAX_VALUE", () => {
        expect(getVariance({ array: [1e200, -1e200], sample: false })).toBe(
            Infinity,
        );
    });
});

describe("getVariance with equal values at Number.MAX_VALUE", () => {
    it("returns 0, not NaN", () => {
        expect(
            getVariance({
                array: [Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE],
            }),
        ).toBe(0);
        expect(
            getVariance({
                array: [Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE],
                sample: false,
            }),
        ).toBe(0);
    });
});
