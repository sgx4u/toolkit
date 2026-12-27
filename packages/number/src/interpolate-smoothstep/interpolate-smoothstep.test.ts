import { describe, expect, it } from "vitest";
import { interpolateSmoothstep } from "./interpolate-smoothstep.js";

describe("interpolateSmoothstep", () => {
    it.each([
        [-1, 0],
        [0.25, 15.625],
        [0.5, 50],
        [2, 100],
    ])("eases at %s", (amount, result) => {
        expect(interpolateSmoothstep({ start: 0, end: 100, amount })).toBe(
            result,
        );
    });

    it("has no answer for a number that is not finite", () => {
        expect(
            interpolateSmoothstep({ start: 0, end: 1, amount: Number.NaN }),
        ).toBeUndefined();
    });

    it("has no answer for an infinite amount", () => {
        expect(
            interpolateSmoothstep({ start: 0, end: 1, amount: Infinity }),
        ).toBeUndefined();
    });
});
