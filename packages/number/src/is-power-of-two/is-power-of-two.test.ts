import { describe, expect, it } from "vitest";
import { isPowerOfTwo } from "./is-power-of-two.js";

describe("isPowerOfTwo", () => {
    it.each([1, 2, 1024, 2 ** 40])("%s is one", (value) => {
        expect(isPowerOfTwo(value)).toBe(true);
    });

    it.each([0, -2, 3, 6, 0.5, Infinity, Number.NaN])("%s is not", (value) => {
        expect(isPowerOfTwo(value)).toBe(false);
    });
});
