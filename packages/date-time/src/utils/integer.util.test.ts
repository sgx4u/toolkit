import { describe, expect, it } from "vitest";
import { readInteger, readIntegerInRange } from "./integer.util.js";

describe("readInteger", () => {
    it("returns a finite integer and undefined otherwise", () => {
        expect(readInteger(3)).toBe(3);
        expect(readInteger(0)).toBe(0);
        expect(readInteger(1.5)).toBeUndefined();
        expect(readInteger(Number.NaN)).toBeUndefined();
        expect(readInteger(Number.POSITIVE_INFINITY)).toBeUndefined();
    });
});

describe("readIntegerInRange", () => {
    it("returns an integer inside the range", () => {
        expect(readIntegerInRange({ value: 1, minimum: 1, maximum: 12 })).toBe(
            1,
        );
        expect(readIntegerInRange({ value: 12, minimum: 1, maximum: 12 })).toBe(
            12,
        );
        expect(
            readIntegerInRange({ value: 0, minimum: 1, maximum: 12 }),
        ).toBeUndefined();
        expect(
            readIntegerInRange({ value: 1.5, minimum: 1, maximum: 12 }),
        ).toBeUndefined();
    });
});
