import { describe, expect, it } from "vitest";
import { getNextPowerOfTwo } from "./get-next-power-of-two.js";

describe("getNextPowerOfTwo", () => {
    it.each([
        [1000, 1024],
        [8, 8],
        [9, 16],
        [0.3, 1],
    ])("rounds %s up", (value, power) => {
        expect(getNextPowerOfTwo(value)).toBe(power);
    });

    it.each([0, -1, Number.NaN, Infinity, 1e308])(
        "has no answer for %s",
        (value) => {
            expect(getNextPowerOfTwo(value)).toBeUndefined();
        },
    );
});
