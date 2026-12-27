import { describe, expect, it, vi } from "vitest";
import { randomInteger } from "./random-integer.js";

describe("randomInteger", () => {
    it.each([
        [0, 1],
        [0.5, 4],
        [0.999_999, 6],
    ])("maps %s into 1 to 6", (sample, result) => {
        expect(
            randomInteger({ lower: 1, upper: 6, random: () => sample }),
        ).toBe(result);
    });

    it("uses Math.random by default", () => {
        const spy = vi.spyOn(Math, "random").mockReturnValue(0);

        expect(randomInteger({ lower: -3, upper: 3 })).toBe(-3);
        spy.mockRestore();
    });

    it("returns the only integer of a one-integer range", () => {
        expect(randomInteger({ lower: 5, upper: 5 })).toBe(5);
    });

    it.each([
        [2, 1],
        [1.5, 3],
        [0, Infinity],
        [Number.NaN, 1],
        [-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
        [0, Number.MAX_SAFE_INTEGER],
    ])("has no answer from %s to %s", (lower, upper) => {
        expect(randomInteger({ lower, upper })).toBeUndefined();
    });

    it("has no answer for bounds a whole number apart that are fractions", () => {
        expect(randomInteger({ lower: 1.5, upper: 3.5 })).toBeUndefined();
    });
});
