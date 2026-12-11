import { describe, expect, it } from "vitest";
import { getWindowAggregates } from "./get-window-aggregates.js";

describe("getWindowAggregates", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(
            getWindowAggregates({ array: [], size: 2, aggregate: "sum" }),
        ).toBeUndefined();
        expect(
            getWindowAggregates({
                array: "no",
                size: 1,
                aggregate: "sum",
            } as never),
        ).toBeUndefined();
    });

    it("slides full and partial windows", () => {
        const values = Object.freeze([1, 2, 3, 4]);
        const windows = getWindowAggregates({
            array: values,
            size: 3,
            step: 2,
            aggregate: "sum",
        });
        expect(windows).toEqual([
            { start: 0, end: 3, items: [1, 2, 3], value: 6 },
            { start: 2, end: 4, items: [3, 4], value: 7 },
        ]);
        expect(windows?.[0]?.items).not.toBe(values);
        expect(
            getWindowAggregates({
                array: values,
                size: 3,
                step: 2,
                aggregate: "sum",
                partial: false,
            }),
        ).toEqual([{ start: 0, end: 3, items: [1, 2, 3], value: 6 }]);
        expect(values).toEqual([1, 2, 3, 4]);
    });

    it("returns an empty array when no full window fits", () => {
        expect(
            getWindowAggregates({
                array: [1, 2],
                size: 3,
                aggregate: "mean",
                partial: false,
            }),
        ).toEqual([]);
    });

    it("computes named aggregates and accepts a function", () => {
        expect(
            getWindowAggregates({
                array: [3, 1, 2],
                size: 3,
                step: 3,
                aggregate: "min",
            }),
        ).toEqual([{ start: 0, end: 3, items: [3, 1, 2], value: 1 }]);
        expect(
            getWindowAggregates({
                array: [3, 1, 2],
                size: 3,
                aggregate: "max",
            })?.[0]?.value,
        ).toBe(3);
        expect(
            getWindowAggregates({
                array: [1, 3],
                size: 2,
                aggregate: "mean",
            })?.[0]?.value,
        ).toBe(2);
        expect(
            getWindowAggregates({
                array: ["a", "bb"],
                size: 1,
                aggregate: (items) => items[0]?.length,
            }),
        ).toEqual([
            { start: 0, end: 1, items: ["a"], value: 1 },
            { start: 1, end: 2, items: ["bb"], value: 2 },
        ]);
    });

    it("throws for a bad size, step, aggregate, or non-numeric item", () => {
        expect(() =>
            getWindowAggregates({ array: [1], size: 0, aggregate: "sum" }),
        ).toThrow(RangeError);
        expect(() =>
            getWindowAggregates({
                array: [1],
                size: 1,
                step: 0,
                aggregate: "sum",
            }),
        ).toThrow(RangeError);
        expect(() =>
            getWindowAggregates({
                array: [1],
                size: 1,
                aggregate: "median" as never,
            }),
        ).toThrow(RangeError);
        expect(() =>
            getWindowAggregates({ array: ["a"], size: 1, aggregate: "sum" }),
        ).toThrow(TypeError);
    });
});

describe("getWindowAggregates with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getWindowAggregates(input as never)).toBeUndefined();
    });
});

describe("getWindowAggregates option validation", () => {
    it("throws a type error when partial is not a boolean", () => {
        expect(() =>
            getWindowAggregates({
                array: [1, 2],
                size: 1,
                aggregate: "sum",
                partial: "yes" as never,
            }),
        ).toThrow(TypeError);
    });

    it("throws a range error when aggregate is omitted", () => {
        expect(() =>
            getWindowAggregates({
                array: [1, 2, 3],
                size: 2,
            } as never),
        ).toThrow(RangeError);
    });

    it("throws a range error when aggregate is not a supported name", () => {
        expect(() =>
            getWindowAggregates({
                array: [1, 2],
                size: 1,
                aggregate: "median" as never,
            }),
        ).toThrow(RangeError);
    });

    it("gives a custom aggregate a copy, so sorting it leaves the window alone", () => {
        const windows = getWindowAggregates({
            array: [3, 1, 2],
            size: 3,
            aggregate: (items) => items.sort()[1],
        });
        expect(windows?.[0]?.items).toEqual([3, 1, 2]);
        expect(windows?.[0]?.value).toBe(2);
    });

    it("keeps a window mean finite when the window sum overflows", () => {
        expect(
            getWindowAggregates({
                array: [1.7e308, 1.7e308, 1.7e308],
                size: 2,
                aggregate: "mean",
                partial: false,
            })?.map((window) => window.value),
        ).toEqual([1.7e308, 1.7e308]);
    });

    it("names the aggregate, not a by it does not have, for a bad item", () => {
        expect(() =>
            getWindowAggregates({ array: ["x"], size: 1, aggregate: "sum" }),
        ).toThrow(
            new TypeError(
                'getWindowAggregates: expected "items" to be finite numbers for a named aggregate, but received "x".',
            ),
        );
    });
});

describe("getWindowAggregates option order", () => {
    it.each([
        {
            scenario: "a size of 0",
            options: { size: 0, aggregate: "sum" },
            error: RangeError,
        },
        {
            scenario: "a step of 0",
            options: { size: 2, step: 0, aggregate: "sum" },
            error: RangeError,
        },
        {
            scenario: "an unknown aggregate",
            options: { size: 2, aggregate: "median" },
            error: RangeError,
        },
        {
            scenario: "a partial that is not a boolean",
            options: { size: 2, aggregate: "sum", partial: "yes" },
            error: TypeError,
        },
    ])(
        "throws for $scenario before the array is checked",
        ({ options, error }) => {
            expect(() =>
                getWindowAggregates({ array: null, ...options } as never),
            ).toThrow(error);
        },
    );
});

describe("getWindowAggregates item limit", () => {
    it("builds exactly 10,000,000 items across the windows and rejects one more", () => {
        // 1,638 full windows of 3,125 and 3,124 partial ones hold exactly
        // 10,000,000 items, so the count passes and the first window's "x"
        // stops the build.
        const atLimit = new Array<unknown>(4762).fill("x");
        expect(() =>
            getWindowAggregates({
                array: atLimit,
                size: 3125,
                aggregate: "sum",
            }),
        ).toThrow(TypeError);

        const overLimit = new Array<unknown>(8140).fill("x");
        expect(() =>
            getWindowAggregates({
                array: overLimit,
                size: 3015,
                step: 2,
                aggregate: "sum",
            }),
        ).toThrow(
            new RangeError(
                'getWindowAggregates: expected "array" to be small enough to build at most 10000000 items in all windows, not 10000001, but received an array of length 8140.',
            ),
        );
    });

    it("counts only the full windows when partial is false", () => {
        // 10,000 full windows of 1,000 items, with no partial windows.
        const array = new Array<unknown>(10_999).fill("x");
        expect(() =>
            getWindowAggregates({
                array,
                size: 1000,
                partial: false,
                aggregate: "sum",
            }),
        ).toThrow(TypeError);
        expect(() =>
            getWindowAggregates({
                array: [...array, "x"],
                size: 1000,
                partial: false,
                aggregate: "sum",
            }),
        ).toThrow(RangeError);
    });
});

describe("getWindowAggregates overflow", () => {
    it("returns Infinity for a sum past Number.MAX_VALUE and a finite mean", () => {
        const array = [Number.MAX_VALUE, Number.MAX_VALUE];
        expect(
            getWindowAggregates({ array, size: 2, aggregate: "sum" })?.[0]
                ?.value,
        ).toBe(Infinity);
        expect(
            getWindowAggregates({ array, size: 2, aggregate: "mean" })?.[0]
                ?.value,
        ).toBe(Number.MAX_VALUE);
    });
});
