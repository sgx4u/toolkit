import { describe, expect, it } from "vitest";
import { getDaysInMonth } from "./get-days-in-month.js";

describe("getDaysInMonth", () => {
    it("matches every documented example", () => {
        expect(getDaysInMonth({ year: 2024, month: 2 })).toBe(29);
        expect(getDaysInMonth({ year: 2023, month: 2 })).toBe(28);
        expect(getDaysInMonth({ year: 1900, month: 2 })).toBe(28);
        expect(getDaysInMonth({ year: 2000, month: 2 })).toBe(29);
        expect(getDaysInMonth({ year: 2024, month: 4 })).toBe(30);
    });

    it("returns 28 through 31, with February 29 in a leap year", () => {
        expect(getDaysInMonth({ year: 2024, month: 1 })).toBe(31);
        expect(getDaysInMonth({ year: 2024, month: 12 })).toBe(31);
        expect(getDaysInMonth({ year: 0, month: 2 })).toBe(29);
        expect(getDaysInMonth({ year: -400, month: 2 })).toBe(29);
        expect(getDaysInMonth({ year: -100, month: 2 })).toBe(28);
    });

    it("returns undefined when the month or year is not usable", () => {
        expect(getDaysInMonth({ year: 2024, month: 0 })).toBeUndefined();
        expect(getDaysInMonth({ year: 2024, month: 13 })).toBeUndefined();
        expect(getDaysInMonth({ year: 2024, month: 1.5 })).toBeUndefined();
        expect(getDaysInMonth({ year: 2024.5, month: 1 })).toBeUndefined();
        expect(getDaysInMonth({ year: Number.NaN, month: 1 })).toBeUndefined();
        expect(
            getDaysInMonth({ year: Number.POSITIVE_INFINITY, month: 1 }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({ year: 2024, month: 2 });

        expect(getDaysInMonth(input)).toBe(29);
        expect(input).toEqual({ year: 2024, month: 2 });
    });
});
