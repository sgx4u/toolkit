import { describe, expect, it } from "vitest";
import { isMultipleOf } from "./is-multiple-of.js";

describe("isMultipleOf", () => {
    it.each([
        [15, 5, true],
        [0.3, 0.1, true],
        [-9, 3, true],
        [0, 3, true],
        [10, 3, false],
        [1, 0, false],
        [Number.NaN, 1, false],
    ])("is %s a multiple of %s", (value, divisor, answer) => {
        expect(isMultipleOf({ value, divisor })).toBe(answer);
    });
});
