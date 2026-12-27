import { describe, expect, it } from "vitest";
import { getPercentageChange } from "./get-percentage-change.js";

describe("getPercentageChange", () => {
    it.each([
        [80, 100, 25],
        [100, 80, -20],
        [-10, -5, 50],
        [1.1, 1.21, 10],
    ])("from %s to %s", (from, to, change) => {
        expect(getPercentageChange({ from, to })).toBe(change);
    });

    it("has no answer from zero or for a bad number", () => {
        expect(getPercentageChange({ from: 0, to: 5 })).toBeUndefined();
        expect(getPercentageChange({ from: 1, to: Infinity })).toBeUndefined();
    });
});
