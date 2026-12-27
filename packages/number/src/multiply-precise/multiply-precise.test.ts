import { describe, expect, it } from "vitest";
import { multiplyPrecise } from "./multiply-precise.js";

describe("multiplyPrecise", () => {
    it.each([
        [19.99, 100, 1999],
        [0.1, 3, 0.3],
        [-1.1, 1.1, -1.21],
        [0, 5, 0],
    ])("multiplies %s and %s", (first, second, product) => {
        expect(multiplyPrecise({ first, second })).toBe(product);
    });

    it("has no answer for input that is not finite", () => {
        expect(multiplyPrecise({ first: Infinity, second: 0 })).toBeUndefined();
        expect(
            multiplyPrecise({ first: 1e200, second: 1e200 }),
        ).toBeUndefined();
    });
});
