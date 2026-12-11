import { describe, expect, it } from "vitest";
import { getExtent } from "./get-extent.js";

describe("getExtent", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getExtent({ array: [] })).toBeUndefined();
        expect(getExtent({ array: "no" } as never)).toBeUndefined();
    });

    it("keeps the first minimum and the first maximum", () => {
        const values = Object.freeze([2, 1, 3, 1, 3]);
        expect(getExtent({ array: values })).toEqual({ min: 1, max: 3 });
        expect(values).toEqual([2, 1, 3, 1, 3]);
        const low = { n: 0, id: "low" };
        const lowAgain = { n: 0, id: "low-again" };
        const high = { n: 5, id: "high" };
        const highAgain = { n: 5, id: "high-again" };
        expect(
            getExtent({
                array: [low, high, lowAgain, highAgain],
                by: "n",
            }),
        ).toEqual({ min: low, max: high });
    });

    it("returns the same item as min and max for a single item", () => {
        expect(getExtent({ array: [7] })).toEqual({ min: 7, max: 7 });
        expect(getExtent({ array: [{ n: 1 }], by: "n" })).toEqual({
            min: { n: 1 },
            max: { n: 1 },
        });
    });

    it("handles negative numbers, bigints and strings", () => {
        expect(getExtent({ array: [-5, -1, -9] })).toEqual({
            min: -9,
            max: -1,
        });
        expect(getExtent({ array: [3n, -2n, 10n] })).toEqual({
            min: -2n,
            max: 10n,
        });
        expect(getExtent({ array: ["pear", "apple", "fig"] })).toEqual({
            min: "apple",
            max: "pear",
        });
    });

    it("throws a TypeError when by is not an iteratee", () => {
        expect(() => getExtent({ array: [1, 2], by: 1.5 as never })).toThrow(
            TypeError,
        );
    });

    it("compares items directly when by is omitted", () => {
        expect(getExtent({ array: ["b", "a", "c"] })).toEqual({
            min: "a",
            max: "c",
        });
    });
});

describe("getExtent with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getExtent(input as never)).toBeUndefined();
    });
});

describe("getExtent by iteratee across several items", () => {
    it("finds a later minimum and a later maximum", () => {
        expect(
            getExtent({ array: [{ n: 3 }, { n: 1 }, { n: 9 }], by: "n" }),
        ).toEqual({ min: { n: 1 }, max: { n: 9 } });
    });

    it("accepts a bare array, as getMin and getMax do", () => {
        expect(getExtent([2, 1, 3, 1])).toEqual({ min: 1, max: 3 });
        expect(getExtent([])).toBeUndefined();
    });
});

describe("getExtent option order", () => {
    it.each([
        { scenario: "a null array", array: null },
        { scenario: "an empty array", array: [] },
        { scenario: "one item", array: [1] },
    ])(
        "throws for a by that is not an iteratee with $scenario",
        ({ array }) => {
            expect(() => getExtent({ array, by: {} } as never)).toThrow(
                TypeError,
            );
        },
    );
});

describe("getExtent items that are not ordered against themselves", () => {
    it.each([
        { scenario: "NaN first", array: [Number.NaN, 1, 2] },
        { scenario: "NaN in the middle", array: [3, Number.NaN, 1] },
        { scenario: "NaN last", array: [1, 2, Number.NaN] },
        { scenario: "a lone NaN", array: [Number.NaN] },
        {
            scenario: "an invalid Date",
            array: [new Date(1), new Date(Number.NaN)],
        },
        { scenario: "undefined", array: [1, undefined] },
        // eslint-disable-next-line no-sparse-arrays
        { scenario: "a hole", array: [1, , 2] },
    ])("throws TypeError for $scenario wherever it sits", ({ array }) => {
        expect(() => getExtent(array)).toThrow(
            /^getExtent: expected "items" to be values ordered by < when `by` is omitted/,
        );
    });

    it("still compares strings and valid dates", () => {
        expect(getExtent(["b", "a", "c"])).toEqual({ min: "a", max: "c" });
        expect(getExtent([new Date(2), new Date(1)])).toEqual({
            min: new Date(1),
            max: new Date(2),
        });
    });
});

describe("getExtent with one item that cannot be compared", () => {
    it("throws the engine's TypeError even for a one-item array", () => {
        // The engine words this error itself, so read its message first.
        const symbol = Symbol("s");
        let engineError: unknown;
        try {
            void ((symbol as unknown as number) <= 0);
        } catch (error) {
            engineError = error;
        }
        expect(engineError).toBeInstanceOf(TypeError);
        expect(() => getExtent([symbol])).toThrow(engineError as TypeError);
    });
});
