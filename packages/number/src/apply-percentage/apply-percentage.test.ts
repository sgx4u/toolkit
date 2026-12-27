import { describe, expect, it } from "vitest";
import { applyPercentage } from "./apply-percentage.js";

describe("applyPercentage", () => {
    it.each([
        [200, 15, 30],
        [19.99, 10, 1.999],
        [-50, 50, -25],
        [10, 0, 0],
    ])("takes %s at %s%%", (value, percent, result) => {
        expect(applyPercentage({ value, percent })).toBe(result);
    });

    it("has no answer for a number that is not finite", () => {
        expect(
            applyPercentage({ value: Number.NaN, percent: 1 }),
        ).toBeUndefined();
    });
});
