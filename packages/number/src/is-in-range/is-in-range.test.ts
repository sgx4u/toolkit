import { describe, expect, it } from "vitest";
import { isInRange } from "./is-in-range.js";

describe("isInRange", () => {
    it("includes both bounds", () => {
        expect(isInRange({ value: 1, lower: 1, upper: 10 })).toBe(true);
        expect(isInRange({ value: 10, lower: 1, upper: 10 })).toBe(true);
        expect(isInRange({ value: 11, lower: 1, upper: 10 })).toBe(false);
    });

    it("can leave the upper bound out", () => {
        expect(
            isInRange({ value: 10, lower: 1, upper: 10, includeUpper: false }),
        ).toBe(false);
    });

    it("is false for NaN and reversed bounds", () => {
        expect(isInRange({ value: Number.NaN, lower: 0, upper: 1 })).toBe(
            false,
        );
        expect(isInRange({ value: 1, lower: 2, upper: 0 })).toBe(false);
    });

    it("is false below the lower bound", () => {
        expect(isInRange({ value: 0, lower: 1, upper: 10 })).toBe(false);
    });
});
