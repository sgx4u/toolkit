import { describe, expect, it, vi } from "vitest";
import { randomNumber } from "./random-number.js";

describe("randomNumber", () => {
    it("maps the sample into the range", () => {
        expect(randomNumber({ lower: 10, upper: 20, random: () => 0.25 })).toBe(
            12.5,
        );
        expect(randomNumber({ lower: 3, upper: 3 })).toBe(3);
    });

    it.each([
        [10, 20],
        [1_798_000_000_000, 1_798_000_001_000],
        [-20, -10],
    ])("leaves %s to %s without its end after rounding", (lower, upper) => {
        const value = randomNumber({
            lower,
            upper,
            random: () => 1 - 2 ** -53,
        });

        expect(value).toBeGreaterThanOrEqual(lower);
        expect(value).toBeLessThan(upper);
    });

    it("stays in the range with Math.random", () => {
        const value = randomNumber({ lower: -1, upper: 1 });

        expect(value).toBeGreaterThanOrEqual(-1);
        expect(value).toBeLessThan(1);
    });

    it.each([
        [2, 1],
        [Number.NaN, 1],
        [0, Infinity],
        [-1e308, 1e308],
    ])("has no answer from %s to %s", (lower, upper) => {
        expect(randomNumber({ lower, upper })).toBeUndefined();
    });

    it("uses Math.random by default", () => {
        const spy = vi.spyOn(Math, "random").mockReturnValue(0.25);
        expect(randomNumber({ lower: 10, upper: 20 })).toBe(12.5);
        spy.mockRestore();
    });
});
