import { describe, expect, it } from "vitest";
import { dividePrecise } from "./divide-precise.js";

describe("dividePrecise", () => {
    it.each([
        [0.3, 0.1, 3],
        [1, 3, 1 / 3],
        [2, 3, 2 / 3],
        [-6, 1.5, -4],
        [6, -0.2, -30],
        [0, 7, 0],
        [1e-7, 1e7, 1e-14],
    ])("divides %s by %s", (first, second, quotient) => {
        expect(dividePrecise({ first, second })).toBe(quotient);
    });

    it("has no answer for zero or input that is not finite", () => {
        expect(dividePrecise({ first: 1, second: 0 })).toBeUndefined();
        expect(dividePrecise({ first: Number.NaN, second: 1 })).toBeUndefined();
    });

    it.each([
        [2405941, 6647858],
        [256771, 5541796],
        [1, 3],
        [5e-324, 3],
    ])("rounds %d / %d as the operator does", (first, second) => {
        expect(dividePrecise({ first, second })).toBe(first / second);
    });

    it("rounds a quotient that lies near the middle of two numbers", () => {
        expect(dividePrecise({ first: 66.7842, second: 40.975 })).toBe(
            1.629876754118365,
        );
    });
});
