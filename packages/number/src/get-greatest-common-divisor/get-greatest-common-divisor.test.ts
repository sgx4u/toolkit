import { describe, expect, it } from "vitest";
import { getGreatestCommonDivisor } from "./get-greatest-common-divisor.js";

describe("getGreatestCommonDivisor", () => {
    it.each([
        [[12, 18, 24], 6],
        [[-12, 18], 6],
        [[7], 7],
        [[0, 0], 0],
        [[0, 5], 5],
        [[7, 13], 1],
    ])("of %j", (values, divisor) => {
        expect(getGreatestCommonDivisor(Object.freeze(values))).toBe(divisor);
    });

    it("has no answer for an empty list or a fraction", () => {
        expect(getGreatestCommonDivisor([])).toBeUndefined();
        expect(getGreatestCommonDivisor([1.5, 3])).toBeUndefined();
    });
});
