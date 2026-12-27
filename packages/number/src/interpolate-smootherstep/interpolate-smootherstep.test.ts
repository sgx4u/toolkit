import { describe, expect, it } from "vitest";
import { interpolateSmootherstep } from "./interpolate-smootherstep.js";

describe("interpolateSmootherstep", () => {
    it.each([
        [-1, 0],
        [0.25, 10.3515625],
        [0.5, 50],
        [2, 100],
    ])("eases at %s", (amount, result) => {
        expect(interpolateSmootherstep({ start: 0, end: 100, amount })).toBe(
            result,
        );
    });

    it("has no answer for a number that is not finite", () => {
        expect(
            interpolateSmootherstep({ start: 0, end: 1, amount: Infinity }),
        ).toBeUndefined();
    });
});
