import { describe, expect, it } from "vitest";
import { interpolateLinear } from "./interpolate-linear.js";

describe("interpolateLinear", () => {
    it.each([
        [0, 10],
        [0.25, 12.5],
        [1, 20],
        [2, 30],
        [-1, 0],
    ])("blends at %s", (amount, result) => {
        expect(interpolateLinear({ start: 10, end: 20, amount })).toBe(result);
    });

    it("has no answer for a number that is not finite", () => {
        expect(
            interpolateLinear({ start: 0, end: 1, amount: Number.NaN }),
        ).toBeUndefined();
    });

    it("ends at end exactly, where the arithmetic would lose it", () => {
        expect(interpolateLinear({ start: 1e17, end: 1, amount: 1 })).toBe(1);
    });
});
