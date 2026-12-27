import { describe, expect, it } from "vitest";
import { interpolateInverse } from "./interpolate-inverse.js";

describe("interpolateInverse", () => {
    it.each([
        [12.5, 0.25],
        [10, 0],
        [20, 1],
        [30, 2],
    ])("places %s", (value, amount) => {
        expect(interpolateInverse({ start: 10, end: 20, value })).toBe(amount);
    });

    it("has no answer for equal ends or NaN", () => {
        expect(
            interpolateInverse({ start: 1, end: 1, value: 1 }),
        ).toBeUndefined();
        expect(
            interpolateInverse({ start: 0, end: 1, value: Number.NaN }),
        ).toBeUndefined();
    });
});
