import { describe, expect, it } from "vitest";
import { roundToIncrement } from "./round-to-increment.js";

describe("roundToIncrement", () => {
    it.each([
        [1.13, 0.25, 1.25],
        [1.125, 0.25, 1.25],
        [-1.13, 0.25, -1.25],
        [0.3, 0.1, 0.3],
        [7, 5, 5],
    ])("rounds %s to a multiple of %s", (value, increment, rounded) => {
        expect(roundToIncrement({ value, increment })).toBe(rounded);
    });

    it("follows the mode", () => {
        expect(
            roundToIncrement({ value: 17, increment: 5, mode: "floor" }),
        ).toBe(15);
        expect(
            roundToIncrement({ value: 11, increment: 5, mode: "ceil" }),
        ).toBe(15);
    });

    it("has no answer for a bad value or increment", () => {
        expect(roundToIncrement({ value: 1, increment: 0 })).toBeUndefined();
        expect(roundToIncrement({ value: 1, increment: -1 })).toBeUndefined();
        expect(
            roundToIncrement({ value: Number.NaN, increment: 1 }),
        ).toBeUndefined();
    });
});
