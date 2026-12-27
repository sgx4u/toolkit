import { describe, expect, it } from "vitest";
import { isCalendarDate, isCompactDate } from "./birth-date.util.js";

describe("birth date helpers", () => {
    it("accepts a real date and rejects an impossible one", () => {
        expect(isCalendarDate("75", "03", "30")).toBe(true);
        expect(isCalendarDate("75", "02", "30")).toBe(false);
        expect(isCalendarDate("75", "13", "01")).toBe(false);
        expect(isCalendarDate("75", "00", "01")).toBe(false);
        expect(isCalendarDate("xx", "03", "30")).toBe(false);
        expect(isCompactDate("750330")).toBe(true);
        expect(isCompactDate("750230")).toBe(false);
        expect(isCompactDate("19750330")).toBe(true);
        expect(isCompactDate("")).toBe(false);
    });

    it("reads a two-digit year from 20 on as 1900 plus that year", () => {
        expect(isCalendarDate("20", "01", "01", true)).toBe(true);
        expect(isCalendarDate("99", "12", "31", true)).toBe(true);
        // 2000 was a leap year and 1900 was not.
        expect(isCalendarDate("00", "02", "29")).toBe(true);
        expect(isCalendarDate("1900", "02", "29")).toBe(false);
    });

    it("refuses a later date only when it is asked to", () => {
        expect(isCompactDate("21990101")).toBe(true);
        expect(isCompactDate("21990101", true)).toBe(false);
        expect(isCompactDate("750330", true)).toBe(true);
    });
});
