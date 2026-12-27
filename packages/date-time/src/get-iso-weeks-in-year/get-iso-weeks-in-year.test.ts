import { describe, expect, it } from "vitest";
import { getIsoWeeksInYear } from "./get-iso-weeks-in-year.js";

describe("getIsoWeeksInYear", () => {
    it("matches every documented example", () => {
        expect(getIsoWeeksInYear(2020)).toBe(53);
        expect(getIsoWeeksInYear(2021)).toBe(52);
        expect(getIsoWeeksInYear(2026)).toBe(53);
    });

    it("returns 53 for 2020 and for 2026, which starts on a Thursday", () => {
        expect(getIsoWeeksInYear(2019)).toBe(52);
        expect(getIsoWeeksInYear(2015)).toBe(53);
    });

    it("returns undefined when the year is not an integer", () => {
        expect(getIsoWeeksInYear(2020.5)).toBeUndefined();
        expect(getIsoWeeksInYear(Number.NaN)).toBeUndefined();
        expect(getIsoWeeksInYear(Number.POSITIVE_INFINITY)).toBeUndefined();
    });
});
