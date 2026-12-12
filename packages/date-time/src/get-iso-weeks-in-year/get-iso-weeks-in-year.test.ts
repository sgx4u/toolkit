import { describe, expect, it } from "vitest";
import { getIsoWeeksInYear } from "../index.js";

describe("getIsoWeeksInYear", () => {
    it("returns 53 for 2020 and for 2026, which starts on a Thursday", () => {
        expect(getIsoWeeksInYear(2020)).toBe(53);
        expect(getIsoWeeksInYear(2026)).toBe(53);
        expect(getIsoWeeksInYear(2021)).toBe(52);
        expect(getIsoWeeksInYear(2019)).toBe(52);
    });

    it("returns undefined when the year is not an integer", () => {
        expect(getIsoWeeksInYear(2020.5)).toBeUndefined();
        expect(getIsoWeeksInYear("2020" as never)).toBeUndefined();
        expect(getIsoWeeksInYear(Number.NaN)).toBeUndefined();
    });
});
