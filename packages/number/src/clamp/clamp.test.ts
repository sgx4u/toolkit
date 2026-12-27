import { describe, expect, it } from "vitest";
import { clamp } from "./clamp.js";

describe("clamp", () => {
    it.each([
        [12, 10],
        [-3, 0],
        [5, 5],
        [Infinity, 10],
    ])("keeps %s in 0 to 10", (value, result) => {
        expect(clamp({ value, lower: 0, upper: 10 })).toBe(result);
    });

    it("has no answer for NaN or reversed bounds", () => {
        expect(
            clamp({ value: Number.NaN, lower: 0, upper: 1 }),
        ).toBeUndefined();
        expect(clamp({ value: 1, lower: 2, upper: 0 })).toBeUndefined();
        expect(
            clamp({ value: 1, lower: Number.NaN, upper: 2 }),
        ).toBeUndefined();
    });
});
