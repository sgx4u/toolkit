import { describe, expect, it } from "vitest";
import { areAlmostEqual } from "./are-almost-equal.js";

describe("areAlmostEqual", () => {
    it.each([
        [0.1 + 0.2, 0.3, true],
        [1e12, 1e12 + 1, true],
        [0, 1e-12, true],
        [1, 1.001, false],
        [Number.NaN, Number.NaN, false],
        [Infinity, Infinity, false],
    ])("compares %s and %s", (first, second, equal) => {
        expect(areAlmostEqual({ first, second })).toBe(equal);
    });

    it("takes a tolerance", () => {
        expect(
            areAlmostEqual({ first: 100, second: 101, tolerance: 0.01 }),
        ).toBe(true);
    });

    it("finds no number equal to an infinite one", () => {
        expect(areAlmostEqual({ first: Infinity, second: 5 })).toBe(false);
    });
});
