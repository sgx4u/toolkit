import { describe, expect, it } from "vitest";
import { getProduct } from "./get-product.js";

describe("getProduct", () => {
    it("multiplies the numbers of a bare array", () => {
        expect(getProduct([2, 3, 4])).toBe(24);
        expect(getProduct([-2, 3])).toBe(-6);
        expect(getProduct([-2, -3])).toBe(6);
        expect(getProduct([0.5, 4])).toBe(2);
    });

    it("accepts an arguments object", () => {
        expect(getProduct({ array: [2, 3, 4] })).toBe(24);
    });

    it("returns 1 for an empty array", () => {
        expect(getProduct([])).toBe(1);
        expect(getProduct({ array: [], by: "n" })).toBe(1);
    });

    it("returns the only item of a one-item array", () => {
        expect(getProduct([7])).toBe(7);
    });

    it("returns 0 when any number is 0", () => {
        expect(getProduct([5, 0, 3])).toBe(0);
    });

    it("reads each number through a property key", () => {
        expect(getProduct({ array: [{ n: 2 }, { n: 5 }], by: "n" })).toBe(10);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getProduct({
                array: ["a", "bb", "ccc"],
                by: (item, index, array) =>
                    item.length + index - array.length + 3,
            }),
        ).toBe(1 * 3 * 5);
    });

    it("multiplies in order with plain floating-point arithmetic", () => {
        expect(getProduct([0.1, 3])).toBe(0.1 * 3);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getProduct(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getProduct(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getProduct({ array: [{ n: 1 }] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
