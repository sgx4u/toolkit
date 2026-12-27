import { describe, expect, it } from "vitest";
import { toDelay } from "./delay.util.js";

describe("toDelay", () => {
    it("cuts only a delay a timer cannot take", () => {
        expect(toDelay(200)).toBe(200);
        expect(toDelay(Number.POSITIVE_INFINITY)).toBe(2_147_483_647);
    });

    it("reads a negative number and NaN as 0", () => {
        expect(toDelay(-5)).toBe(0);
        expect(toDelay(Number.NaN)).toBe(0);
    });
});
