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
