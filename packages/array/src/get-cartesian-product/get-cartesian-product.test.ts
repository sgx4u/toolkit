import { describe, expect, it } from "vitest";
import { getCartesianProduct } from "./get-cartesian-product.js";

describe("getCartesianProduct", () => {
    it("varies the last array fastest", () => {
        expect(
            getCartesianProduct([
                [1, 2],
                ["a", "b"],
            ]),
        ).toEqual([
            [1, "a"],
            [1, "b"],
            [2, "a"],
            [2, "b"],
        ]);
    });

    it("accepts an arguments object", () => {
        expect(getCartesianProduct({ arrays: [[true, false], [0]] })).toEqual([
            [true, 0],
            [false, 0],
        ]);
    });

    it("handles three arrays of different lengths", () => {
        expect(getCartesianProduct([[1], [2, 3], [4, 5, 6]])).toEqual([
            [1, 2, 4],
            [1, 2, 5],
            [1, 2, 6],
            [1, 3, 4],
            [1, 3, 5],
            [1, 3, 6],
        ]);
    });

    it("wraps each item of a single array in a tuple", () => {
        expect(getCartesianProduct([[1, 2]])).toEqual([[1], [2]]);
    });

    it("returns no tuples for an empty list or any empty array", () => {
        expect(getCartesianProduct([])).toEqual([]);
        expect(getCartesianProduct([[1, 2], []])).toEqual([]);
        expect(getCartesianProduct([[], [1, 2]])).toEqual([]);
    });

    it("does not mutate the inputs and returns new tuples", () => {
        const first = [1, 2];
        const arrays = [first, [3]];
        const tuples = getCartesianProduct(arrays);

        expect(first).toEqual([1, 2]);
        expect(arrays).toEqual([[1, 2], [3]]);
        expect(tuples[0]).not.toBe(tuples[1]);
    });

    it("builds exactly the limit of tuples", () => {
        const thousand = Array.from({ length: 1000 }, (_, index) => index);

        const tuples = getCartesianProduct([thousand, thousand]);

        expect(tuples).toHaveLength(1_000_000);
        expect(tuples[999_999]).toEqual([999, 999]);
    });

    it("throws just past the limit, before building anything", () => {
        const thousand = Array.from({ length: 1000 }, (_, index) => index);

        expect(() => getCartesianProduct([thousand, thousand, [1, 2]])).toThrow(
            RangeError,
        );
        expect(() =>
            getCartesianProduct([Array.from({ length: 1_000_001 })]),
        ).toThrow(
            "getCartesianProduct: the call would create more than 1000000 items",
        );
    });

    it("throws for a list long enough to overflow the count", () => {
        const arrays = Array.from({ length: 2000 }, () => [1, 2, 3]);

        expect(() => getCartesianProduct(arrays)).toThrow(RangeError);
    });
});
