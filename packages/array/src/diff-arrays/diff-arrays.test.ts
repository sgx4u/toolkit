import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { diffArrays } from "./diff-arrays.js";

describe("diffArrays", () => {
    it("returns undefined when either side is not an array", () => {
        expect(
            diffArrays({ first: "no", second: [1] } as never),
        ).toBeUndefined();
        expect(
            diffArrays({ first: [1], second: null } as never),
        ).toBeUndefined();
        expect(diffArrays(undefined as never)).toBeUndefined();
    });

    it("consumes one occurrence per match, in appearance order", () => {
        const first = Object.freeze([1, 1, 2]);
        const second = Object.freeze([1, 3]);
        const diff = diffArrays({ first, second });
        expect(diff).toEqual({ removed: [1, 2], added: [3] });
        expect(diff?.removed).not.toBe(first);
        expect(first).toEqual([1, 1, 2]);
        expect(second).toEqual([1, 3]);
    });

    it("matches NaN and accepts a custom equals", () => {
        expect(
            diffArrays({ first: [Number.NaN, 1], second: [Number.NaN] }),
        ).toEqual({ removed: [1], added: [] });
        expect(
            diffArrays({
                first: ["a", "B"],
                second: ["A"],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual({ removed: ["B"], added: [] });
    });

    it("throws when equals is not a function", () => {
        expect(() =>
            diffArrays({ first: [1], second: [1], equals: "no" as never }),
        ).toThrow(TypeError);
    });
});

function caseInsensitiveEquals({
    left,
    right,
}: {
    left: string;
    right: string;
}): boolean {
    return left.toLowerCase() === right.toLowerCase();
}

describe("diffArrays with a custom equals", () => {
    it("matches case-insensitively with a custom equals", () => {
        expect(
            diffArrays({
                first: ["a", "b"],
                second: ["A", "c"],
                equals: caseInsensitiveEquals,
            }),
        ).toEqual({ added: ["c"], removed: ["b"] });
        expect(diffArrays({ first: ["a", "b"], second: ["A", "c"] })).toEqual({
            added: ["A", "c"],
            removed: ["a", "b"],
        });
    });

    it("diffs large arrays in linear time under the default equality", () => {
        const first = Array.from({ length: 50_000 }, (_, index) => index);
        const second = [...first].reverse();
        second.push(-1);
        const started = performance.now();
        const diff = diffArrays({ first, second });
        expect(performance.now() - started).toBeLessThan(1000);
        expect(diff).toEqual({ added: [-1], removed: [] });
    });

    it("gives the same diff under the default equality as an explicit SameValueZero", () => {
        const value = fc.oneof(
            fc.integer({ min: 0, max: 4 }),
            fc.constantFrom(Number.NaN, -0, 0),
        );
        fc.assert(
            fc.property(
                fc.array(value, { maxLength: 12 }),
                fc.array(value, { maxLength: 12 }),
                (first, second) => {
                    expect(diffArrays({ first, second })).toEqual(
                        diffArrays({
                            first,
                            second,
                            equals: ({ left, right }) =>
                                left === right ||
                                (Number.isNaN(left) && Number.isNaN(right)),
                        }),
                    );
                },
            ),
            { numRuns: 1000, seed: 1 },
        );
    });
});

describe("diffArrays option order", () => {
    it("throws for an invalid equals before the arrays are checked", () => {
        expect(() =>
            diffArrays({ first: 5, second: 5, equals: 5 } as never),
        ).toThrow(TypeError);
    });
});

describe("diffArrays with a sparse array", () => {
    it("reads a hole as undefined", () => {
        // eslint-disable-next-line no-sparse-arrays -- hole under test
        expect(diffArrays({ first: [, 1], second: [undefined, 1] })).toEqual({
            added: [],
            removed: [],
        });
    });
});
