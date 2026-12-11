import { describe, expect, it } from "vitest";
import { getProduct } from "./get-product.js";

describe("getProduct", () => {
    it("returns 1 for an empty array and undefined for a non-array", () => {
        expect(getProduct({ array: [] })).toBe(1);
        expect(getProduct(null as never)).toBeUndefined();
    });

    it("multiplies finite numbers", () => {
        const values = Object.freeze([2, 3, 4]);
        expect(getProduct({ array: values })).toBe(24);
        expect(getProduct({ array: [0, 5] })).toBe(0);
        expect(getProduct({ array: [-2, -3] })).toBe(6);
        expect(values).toEqual([2, 3, 4]);
    });

    it("throws when by does not return a finite number", () => {
        expect(() =>
            getProduct({ array: [{ n: 1 }, { n: "x" }], by: "n" }),
        ).toThrow(TypeError);
    });
});

describe("getProduct with a non-array array", () => {
    it.each([
        { scenario: "a string", array: "abc" },
        { scenario: "undefined", array: undefined },
        { scenario: "an array-like object", array: { length: 1, 0: 1 } },
    ])("returns undefined for $scenario", ({ array }) => {
        expect(
            getProduct({
                array,
                predicate: () => true,
                isBetter: () => true,
            } as never),
        ).toBeUndefined();
    });

    it("accepts a bare array", () => {
        expect(getProduct([1, 2, 3])).toEqual(6);
        expect(getProduct([1, 2, 3])).toEqual(getProduct({ array: [1, 2, 3] }));
        expect(getProduct([])).toBe(getProduct({ array: [] }));
    });
});

describe("getProduct option order", () => {
    it("checks by before the array", () => {
        expect(() => getProduct({ array: null, by: {} } as never)).toThrow(
            TypeError,
        );
    });
});

describe("getProduct overflow", () => {
    it("returns Infinity when a partial product passes Number.MAX_VALUE", () => {
        expect(getProduct({ array: [1e200, 1e200, 1e-200] })).toBe(Infinity);
        expect(getProduct({ array: [-1e200, 1e200] })).toBe(-Infinity);
    });
});

describe("getProduct with a zero after an overflow", () => {
    it("returns the signed zero, not NaN", () => {
        expect(Object.is(getProduct({ array: [1e200, 1e200, 0] }), 0)).toBe(
            true,
        );
        expect(Object.is(getProduct({ array: [1e200, 1e200, -0] }), -0)).toBe(
            true,
        );
        expect(
            Object.is(getProduct({ array: [-1e200, 1e200, 0, 2] }), -0),
        ).toBe(true);
        expect(Object.is(getProduct({ array: [-1, 0] }), -1 * 0)).toBe(true);
    });
});
