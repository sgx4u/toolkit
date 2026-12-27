import { describe, expect, it } from "vitest";
import { interpolateAngle } from "./interpolate-angle.js";

describe("interpolateAngle", () => {
    it.each([
        [350, 10, 360],
        [10, 350, 0],
        [0, 90, 45],
    ])("turns from %s to %s the short way", (start, end, result) => {
        expect(
            interpolateAngle({ start, end, amount: 0.5, unit: "degrees" }),
        ).toBe(result);
    });

    it("uses radians by default", () => {
        expect(
            interpolateAngle({ start: 0, end: Math.PI / 2, amount: 0.5 }),
        ).toBeCloseTo(Math.PI / 4);
    });

    it("has no answer for a number that is not finite", () => {
        expect(
            interpolateAngle({ start: Infinity, end: 0, amount: 1 }),
        ).toBeUndefined();
    });

    it("turns the short way past a full circle of radians", () => {
        expect(
            interpolateAngle({ start: 0.1, end: 2 * Math.PI - 0.1, amount: 1 }),
        ).toBeCloseTo(-0.1);
    });
});
