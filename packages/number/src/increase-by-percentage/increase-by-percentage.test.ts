import { describe, expect, it } from "vitest";
import { increaseByPercentage } from "./increase-by-percentage.js";

describe("increaseByPercentage", () => {
    it.each([
        [100, 18, 118],
        [1.1, 10, 1.21],
        [50, -10, 45],
    ])("raises %s by %s%%", (value, percent, result) => {
        expect(increaseByPercentage({ value, percent })).toBe(result);
    });

    it("has no answer for a number that is not finite", () => {
        expect(
            increaseByPercentage({ value: 1, percent: Infinity }),
        ).toBeUndefined();
    });
});
