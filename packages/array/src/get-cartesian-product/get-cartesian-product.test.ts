import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getCartesianProduct } from "./get-cartesian-product.js";

describe("getCartesianProduct", () => {
    it("varies the last array fastest", () => {
        const arrays = Object.freeze([
            Object.freeze([1, 2]),
            Object.freeze(["a", "b"]),
        ]);
        const product = getCartesianProduct({ arrays });
        expect(product).toEqual([
            [1, "a"],
            [1, "b"],
            [2, "a"],
            [2, "b"],
        ]);
        expect(product?.[0]).not.toBe(arrays[0]);
        expect(arrays[0]).toEqual([1, 2]);
    });

    it("returns an empty array when the list or any array is empty", () => {
        expect(getCartesianProduct({ arrays: [] })).toEqual([]);
        expect(getCartesianProduct({ arrays: [[1, 2], []] })).toEqual([]);
    });

    it("returns undefined when a slot is not an array", () => {
        expect(
            getCartesianProduct({ arrays: [[1], "no"] } as never),
        ).toBeUndefined();
        expect(getCartesianProduct({ arrays: "no" } as never)).toBeUndefined();
    });
});

describe("getCartesianProduct with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getCartesianProduct(input as never)).toBeUndefined();
    });

    it("throws before building more than 1,000,000 tuples", () => {
        const array = Array.from({ length: 1001 }, (_, index) => index);
        expect(() => getCartesianProduct({ arrays: [array, array] })).toThrow(
            RangeError,
        );
        expect(getCartesianProduct({ arrays: [array, array, []] })).toEqual([]);
        expect(getCartesianProduct({ arrays: [array, [1]] })).toHaveLength(
            1001,
        );
    });

    it("returns [] for an empty array after lengths whose product overflows", () => {
        const arrays = [
            ...Array.from({ length: 400 }, () => [
                0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
            ]),
            [],
        ];
        expect(getCartesianProduct({ arrays })).toEqual([]);
    });

    it("throws before building more than 10,000,000 items across the tuples", () => {
        const arrays = [...new Array<number[]>(5_000_001).fill([0]), [0, 1]];
        expect(() => getCartesianProduct({ arrays })).toThrow(RangeError);
    });
});

describe("getCartesianProduct against a reference", () => {
    /** Builds the product level by level, the plain way. */
    const referenceProduct = (
        arrays: readonly (readonly number[])[],
    ): number[][] => {
        if (arrays.length === 0) return [];

        let tuples: number[][] = [[]];
        for (const array of arrays) {
            tuples = tuples.flatMap((tuple) =>
                array.map((item) => [...tuple, item]),
            );
        }

        return tuples;
    };

    it("matches the reference for random lists of arrays", () => {
        fc.assert(
            fc.property(
                fc.array(fc.array(fc.integer(), { maxLength: 4 }), {
                    maxLength: 5,
                }),
                (arrays) => {
                    const product = getCartesianProduct({ arrays });
                    expect(product).toEqual(referenceProduct(arrays));
                    expect(new Set(product).size).toBe(product?.length);
                },
            ),
            { numRuns: 300, seed: 1 },
        );
    });
});

describe("getCartesianProduct work", () => {
    it("builds one tuple from 100,000 one-item arrays without copying it per array", () => {
        const arrays = new Array<number[]>(100_000).fill([7]);
        const product = getCartesianProduct({ arrays });
        expect(product).toHaveLength(1);
        expect(product?.[0]).toHaveLength(100_000);
        expect(product?.[0]?.every((item) => item === 7)).toBe(true);
    });
});

describe("getCartesianProduct at the D-005 limits", () => {
    const thousand = Array.from({ length: 1000 }, (_, index) => index);

    it("builds 1000 x 1000 as 1,000,000 tuples and throws for 1000 x 1001", () => {
        expect(
            getCartesianProduct({ arrays: [thousand, thousand] }),
        ).toHaveLength(1_000_000);
        const larger = [...thousand, 1000];
        expect(() =>
            getCartesianProduct({ arrays: [thousand, larger] }),
        ).toThrow(RangeError);
    });

    it("builds 10,000,000 items across the tuples and throws for 11,000,000", () => {
        const ones = new Array<number[]>(9).fill([0]);
        const product = getCartesianProduct({
            arrays: [thousand, thousand, ...ones.slice(1)],
        });
        expect(product).toHaveLength(1_000_000);
        expect(product?.[0]).toHaveLength(10);
        expect(() =>
            getCartesianProduct({ arrays: [thousand, thousand, ...ones] }),
        ).toThrow(RangeError);
    });
});

describe("getCartesianProduct with a bare list of arrays", () => {
    it("treats a bare list as { arrays }", () => {
        const arrays = [
            [1, 2],
            ["a", "b"],
        ];
        expect(getCartesianProduct(arrays)).toEqual([
            [1, "a"],
            [1, "b"],
            [2, "a"],
            [2, "b"],
        ]);
        expect(getCartesianProduct([])).toEqual([]);
        expect(getCartesianProduct([[1], "no"] as never)).toBeUndefined();
    });
});
