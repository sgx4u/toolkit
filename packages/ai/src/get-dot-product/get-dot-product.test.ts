import { describe, expect, it } from "vitest";
import { getDotProduct } from "./get-dot-product.js";

describe("getDotProduct", () => {
    it("adds the products", () => {
        expect(getDotProduct({ first: [1, 2], second: [3, 4] })).toBe(11);
        expect(
            getDotProduct({
                first: new Float32Array([0.5, -1]),
                second: [2, 1],
            }),
        ).toBe(0);
    });

    it("gives 0 for empty and zero vectors", () => {
        expect(getDotProduct({ first: [], second: [] })).toBe(0);
        expect(getDotProduct({ first: [0, 0], second: [1, 2] })).toBe(0);
    });

    it("throws for different lengths", () => {
        expect(() => getDotProduct({ first: [1], second: [1, 2] })).toThrow(
            new RangeError(
                "getDotProduct: vectors must have the same length, received 1 and 2",
            ),
        );
    });
});
