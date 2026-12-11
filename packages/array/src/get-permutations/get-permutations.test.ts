import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getPermutations } from "./get-permutations.js";

describe("getPermutations", () => {
    it("returns the six permutations of three items", () => {
        const values = Object.freeze([1, 2, 3]);
        const permutations = getPermutations({ array: values });
        expect(permutations).toEqual([
            [1, 2, 3],
            [1, 3, 2],
            [2, 1, 3],
            [2, 3, 1],
            [3, 1, 2],
            [3, 2, 1],
        ]);
        expect(permutations).not.toBe(values);
        expect(values).toEqual([1, 2, 3]);
    });

    it("permutes a prefix and repeats duplicate values by index", () => {
        expect(getPermutations({ array: [1, 2, 3], size: 2 })).toEqual([
            [1, 2],
            [1, 3],
            [2, 1],
            [2, 3],
            [3, 1],
            [3, 2],
        ]);
        expect(getPermutations({ array: ["x", "x"] })).toEqual([
            ["x", "x"],
            ["x", "x"],
        ]);
    });

    it("returns one empty permutation when size is 0", () => {
        expect(getPermutations({ array: [1, 2], size: 0 })).toEqual([[]]);
    });

    it("returns an empty array when size is greater than the length", () => {
        expect(getPermutations({ array: [1], size: 2 })).toEqual([]);
    });

    it("returns undefined when array is not an array", () => {
        expect(
            getPermutations({ array: null, size: 1 } as never),
        ).toBeUndefined();
    });

    it("throws when size is not a non-negative integer", () => {
        expect(() => getPermutations({ array: [1], size: -1 })).toThrow(
            RangeError,
        );
    });

    it("checks size before the array", () => {
        expect(() =>
            getPermutations({ array: "no", size: -1 } as never),
        ).toThrow(RangeError);
        expect(() =>
            getPermutations({ array: null, size: "2" } as never),
        ).toThrow(TypeError);
    });

    it("returns one permutation for every way to order size indexes", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer(), { maxLength: 6 }),
                fc.option(fc.nat({ max: 7 }), { nil: undefined }),
                (values, size) => {
                    const permutations = getPermutations(
                        size === undefined
                            ? { array: values }
                            : { array: values, size },
                    );
                    const chosen = size === undefined ? values.length : size;
                    if (chosen > values.length) {
                        expect(permutations).toEqual([]);
                        return;
                    }

                    let expected = 1;
                    for (let index = 0; index < chosen; index += 1) {
                        expected *= values.length - index;
                    }
                    expect(permutations).toHaveLength(expected);
                },
            ),
            { numRuns: 25, seed: 1 },
        );
    });
});

describe("getPermutations with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getPermutations(input as never)).toBeUndefined();
    });

    it("throws before building more than 1,000,000 permutations", () => {
        const array = Array.from({ length: 10 }, (_, index) => index);
        expect(() => getPermutations({ array })).toThrow(
            new RangeError(
                'getPermutations: expected "array" to be small enough to build at most 1000000 permutations, not 3628800, but received an array of length 10.',
            ),
        );
        const longArray = Array.from({ length: 1001 }, (_, index) => index);
        expect(() => getPermutations({ array: longArray, size: 2 })).toThrow(
            RangeError,
        );
        expect(getPermutations({ array: longArray, size: 1 })).toHaveLength(
            1001,
        );
        expect(getPermutations({ array, size: 11 })).toEqual([]);
    });

    it("accepts a bare array", () => {
        expect(getPermutations([1, 2, 3])).toEqual(
            getPermutations({ array: [1, 2, 3] }),
        );
    });
});

describe("getPermutations at the D-005 limits", () => {
    it("builds P(1,000,000, 1) as 1,000,000 permutations and throws for P(1,000,001, 1)", () => {
        const array = new Array<number>(1_000_000).fill(0);
        expect(getPermutations({ array, size: 1 })).toHaveLength(1_000_000);
        expect(() =>
            getPermutations({ array: [...array, 0], size: 1 }),
        ).toThrow(RangeError);
    });

    it("builds P(1000, 2) as 999,000 permutations", () => {
        const array = Array.from({ length: 1000 }, (_, index) => index);
        expect(getPermutations({ array, size: 2 })).toHaveLength(999_000);
    });
});
