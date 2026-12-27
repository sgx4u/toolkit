import { describe, expect, it } from "vitest";
import { decreaseByPercentage } from "./decrease-by-percentage.js";

describe("decreaseByPercentage", () => {
    it.each([
        [80, 25, 60],
        [1, 10, 0.9],
        [50, 100, 0],
    ])("lowers %s by %s%%", (value, percent, result) => {
        expect(decreaseByPercentage({ value, percent })).toBe(result);
    });

    it("has no answer for a number that is not finite", () => {
        expect(
            decreaseByPercentage({ value: Number.NaN, percent: 1 }),
        ).toBeUndefined();
    });
});
