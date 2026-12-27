import { describe, expect, it } from "vitest";
import { isOdd } from "./is-odd.js";

describe("isOdd", () => {
    it.each([
        [3, true],
        [-3, true],
        [2, false],
        [1.5, false],
        [Infinity, false],
    ])("%s", (value, odd) => {
        expect(isOdd(value)).toBe(odd);
    });
});
