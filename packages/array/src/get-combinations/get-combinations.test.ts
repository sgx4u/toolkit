import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getCombinations } from "./get-combinations.js";

describe("getCombinations", () => {
    it("returns combinations in lexicographic index order", () => {
        const values = Object.freeze([1, 2, 3]);
        const combinations = getCombinations({ array: values, size: 2 });
        expect(combinations).toEqual([
            [1, 2],
            [1, 3],
            [2, 3],
        ]);
        expect(combinations?.[0]).not.toBe(values);
        expect(values).toEqual([1, 2, 3]);
    });

    it("returns one empty combination when size is 0", () => {
        expect(getCombinations({ array: [1, 2], size: 0 })).toEqual([[]]);
        expect(getCombinations({ array: [], size: 0 })).toEqual([[]]);
    });

    it("returns an empty array when size is greater than the length", () => {
        expect(getCombinations({ array: [1, 2], size: 3 })).toEqual([]);
    });

    it("returns undefined when array is not an array", () => {
        expect(
            getCombinations({ array: "no", size: 1 } as never),
        ).toBeUndefined();
    });

    it("throws when size is not a non-negative integer", () => {
        expect(() => getCombinations({ array: [1], size: -1 })).toThrow(
            RangeError,
        );
        expect(() =>
            getCombinations({ array: [1], size: "2" as never }),
        ).toThrow(TypeError);
    });

    it("checks size before the array", () => {
        expect(() =>
            getCombinations({ array: "no", size: -1 } as never),
        ).toThrow(RangeError);
        expect(() =>
            getCombinations({ array: null, size: "2" } as never),
        ).toThrow(TypeError);
    });

    it("returns one combination for every way to choose size indexes", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer(), { maxLength: 7 }),
                fc.nat({ max: 8 }),
                (values, size) => {
                    const combinations = getCombinations({
                        array: values,
                        size,
                    });
                    if (size > values.length) {
                        expect(combinations).toEqual([]);
                        return;
                    }

                    let expected = 1;
                    for (let index = 0; index < size; index += 1) {
                        expected =
                            (expected * (values.length - index)) / (index + 1);
                    }
                    expect(combinations).toHaveLength(expected);
                },
            ),
            { numRuns: 25, seed: 1 },
        );
    });
});

describe("getCombinations with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getCombinations(input as never)).toBeUndefined();
    });

    it("does not walk branches that cannot reach size items", () => {
        let reads = 0;
        const values = new Proxy(
            Array.from({ length: 20 }, (_, index) => index),
            {
                get(target, property, receiver) {
                    if (
                        typeof property === "string" &&
                        /^\d+$/.test(property)
                    ) {
                        reads += 1;
                    }
                    return Reflect.get(target, property, receiver) as unknown;
                },
            },
        );
        const combinations = getCombinations({ array: values, size: 19 });
        expect(combinations).toHaveLength(20);
        expect(combinations?.[0]).toEqual(
            Array.from({ length: 19 }, (_, index) => index),
        );
        expect(reads).toBeLessThan(1000);
    });

    it("builds a combination as long as a large array without deep recursion", () => {
        const array = Array.from({ length: 20_000 }, (_, index) => index);
        expect(getCombinations({ array, size: 20_000 })).toEqual([array]);
    });

    it("throws before building more than 1,000,000 combinations", () => {
        const array = Array.from({ length: 25 }, (_, index) => index);
        expect(() => getCombinations({ array, size: 12 })).toThrow(
            new RangeError(
                'getCombinations: expected "size" to be small enough to build at most 1000000 combinations, not 5200300, but received 12.',
            ),
        );
        // The count is symmetric, so a size near the length is checked too.
        const longArray = new Array<number>(1_000_001);
        expect(() => getCombinations({ array: longArray, size: 1 })).toThrow(
            RangeError,
        );
        expect(() =>
            getCombinations({ array: longArray, size: 1_000_000 }),
        ).toThrow(RangeError);
    });

    it("builds every combination below the limit", () => {
        const array = Array.from({ length: 1000 }, (_, index) => index);
        expect(getCombinations({ array, size: 1 })).toHaveLength(1000);
        expect(getCombinations({ array, size: 1001 })).toEqual([]);
    });

    it("throws before building more than 10,000,000 items across the combinations", () => {
        const array = new Array<number>(1_000_000);
        expect(() => getCombinations({ array, size: 999_999 })).toThrow(
            new RangeError(
                'getCombinations: expected "size" to be small enough to build at most 10000000 items in all combinations, not 999999000000, but received 999999.',
            ),
        );
    });
});

describe("getCombinations at the D-005 limits", () => {
    it("builds C(1,000,000, 1) as 1,000,000 combinations", () => {
        const array = new Array<number>(1_000_000).fill(0);
        expect(getCombinations({ array, size: 1 })).toHaveLength(1_000_000);
    });

    it("builds C(3162, 3161) as 3,162 combinations of 9,995,082 items and throws for C(3163, 3162)", () => {
        const array = Array.from({ length: 3162 }, (_, index) => index);
        const combinations = getCombinations({ array, size: 3161 });
        expect(combinations).toHaveLength(3162);
        expect(combinations?.[0]).toHaveLength(3161);
        const larger = [...array, 3162];
        expect(() => getCombinations({ array: larger, size: 3162 })).toThrow(
            RangeError,
        );
    });
});
