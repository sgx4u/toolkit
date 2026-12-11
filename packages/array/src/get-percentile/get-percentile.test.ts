import { describe, expect, it } from "vitest";
import { getPercentile } from "./get-percentile.js";

describe("getPercentile", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getPercentile({ array: [], percentile: 50 })).toBeUndefined();
        expect(
            getPercentile({ array: "no", percentile: 50 } as never),
        ).toBeUndefined();
    });

    it("interpolates by default and can round to the nearest rank", () => {
        const values = Object.freeze([1, 2, 3, 4]);
        expect(getPercentile({ array: values, percentile: 0 })).toBe(1);
        expect(getPercentile({ array: values, percentile: 100 })).toBe(4);
        expect(getPercentile({ array: values, percentile: 50 })).toBe(2.5);
        expect(
            getPercentile({ array: values, percentile: 50, method: "nearest" }),
        ).toBe(3);
        expect(getPercentile({ array: [9], percentile: 0 })).toBe(9);
        expect(getPercentile({ array: [9], percentile: 100 })).toBe(9);
        expect(values).toEqual([1, 2, 3, 4]);
    });

    it("throws when percentile or method is unusable", () => {
        expect(() => getPercentile({ array: [1], percentile: -1 })).toThrow(
            RangeError,
        );
        expect(() => getPercentile({ array: [1], percentile: 101 })).toThrow(
            RangeError,
        );
        expect(() =>
            getPercentile({ array: [1], percentile: Number.NaN }),
        ).toThrow(RangeError);
        expect(() =>
            getPercentile({
                array: [1],
                percentile: 50,
                method: "cubic" as never,
            }),
        ).toThrow(RangeError);
    });
});

describe("getPercentile with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getPercentile(input as never)).toBeUndefined();
    });
});

describe("getPercentile by iteratee", () => {
    it("reads each number through by", () => {
        expect(
            getPercentile({
                array: [{ n: 10 }, { n: 20 }, { n: 30 }],
                by: "n",
                percentile: 50,
            }),
        ).toBe(20);
    });

    it("throws a type error when by is not an iteratee", () => {
        expect(() =>
            getPercentile({ array: [1], by: 5 as never, percentile: 50 }),
        ).toThrow(TypeError);
    });

    it("returns the value itself for constant data at every percentile", () => {
        for (const percentile of [0, 10, 20, 30, 50, 70, 90, 100]) {
            expect(getPercentile({ array: [0.1, 0.1], percentile })).toBe(0.1);
        }
    });

    it("stays finite between neighbours whose difference overflows", () => {
        expect(
            getPercentile({ array: [-1.7e308, 1.7e308], percentile: 50 }),
        ).toBe(0);
        const quarter = getPercentile({
            array: [-1.7e308, 1.7e308],
            percentile: 25,
        }) as number;
        // Weighting two values this large rounds in the last bit.
        expect(Math.abs(quarter / -0.85e308 - 1)).toBeLessThan(1e-15);
    });
});

describe("getPercentile rank", () => {
    it("multiplies before dividing, so a whole rank stays whole", () => {
        const array = Array.from({ length: 26 }, (_, index) =>
            index < 8 ? index : 1e15,
        );
        expect(getPercentile({ array, percentile: 28 })).toBe(7);
    });
});

describe("getPercentile option order", () => {
    it.each([
        {
            scenario: "a percentile that is not a number",
            options: { percentile: "50" },
            error: TypeError,
        },
        {
            scenario: "a percentile above 100",
            options: { percentile: 101 },
            error: RangeError,
        },
        {
            scenario: "an unknown method",
            options: { percentile: 50, method: "lower" },
            error: RangeError,
        },
        {
            scenario: "a by that is not an iteratee",
            options: { percentile: 50, by: {} },
            error: TypeError,
        },
    ])(
        "throws for $scenario before the array is checked",
        ({ options, error }) => {
            expect(() =>
                getPercentile({ array: null, ...options } as never),
            ).toThrow(error);
        },
    );
});

describe("getPercentile with values near Number.MAX_VALUE", () => {
    it("interpolates without overflowing", () => {
        expect(
            getPercentile({
                array: [Number.MAX_VALUE, Number.MAX_VALUE],
                percentile: 50,
            }),
        ).toBe(Number.MAX_VALUE);
        expect(
            getPercentile({
                array: [-Number.MAX_VALUE, Number.MAX_VALUE],
                percentile: 50,
            }),
        ).toBe(0);
    });
});
