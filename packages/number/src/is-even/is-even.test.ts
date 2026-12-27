import { describe, expect, it } from "vitest";
import { isEven } from "./is-even.js";

describe("isEven", () => {
    it.each([
        [4, true],
        [0, true],
        [-2, true],
        [3, false],
        [1.5, false],
        [Number.NaN, false],
    ])("%s", (value, even) => {
        expect(isEven(value)).toBe(even);
    });
});
