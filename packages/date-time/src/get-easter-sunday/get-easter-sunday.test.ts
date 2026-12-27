import { describe, expect, it } from "vitest";
import { getEasterSunday } from "./get-easter-sunday.js";

describe("getEasterSunday", () => {
    it("matches every documented example", () => {
        expect(getEasterSunday(2026)).toEqual({
            year: 2026,
            month: 4,
            day: 5,
        });
        expect(getEasterSunday({ year: 2026, tradition: "orthodox" })).toEqual({
            year: 2026,
            month: 4,
            day: 12,
        });
        expect(getEasterSunday({ year: 2024 })).toEqual({
            year: 2024,
            month: 3,
            day: 31,
        });
    });

    it("computes western and orthodox Easter", () => {
        expect(getEasterSunday({ year: 2025 })).toEqual({
            year: 2025,
            month: 4,
            day: 20,
        });
        expect(getEasterSunday({ year: 2024, tradition: "orthodox" })).toEqual({
            year: 2024,
            month: 5,
            day: 5,
        });
        expect(getEasterSunday({ year: 1583 })).toEqual({
            year: 1583,
            month: 4,
            day: 10,
        });
        expect(getEasterSunday({ year: 9999 })).toBeDefined();
        expect(getEasterSunday({ year: 1500 })).toBeUndefined();
        expect(getEasterSunday({ year: 10000 })).toBeUndefined();
        expect(getEasterSunday({ year: 1582 })).toBeUndefined();
    });

    it("returns undefined for a non-integer year", () => {
        expect(getEasterSunday({ year: 2024.5 })).toBeUndefined();
        expect(getEasterSunday(Number.NaN)).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            year: 2026,
            tradition: "western" as const,
        });

        expect(getEasterSunday(input)).toEqual({
            year: 2026,
            month: 4,
            day: 5,
        });
        expect(input).toEqual({ year: 2026, tradition: "western" });
    });
});
