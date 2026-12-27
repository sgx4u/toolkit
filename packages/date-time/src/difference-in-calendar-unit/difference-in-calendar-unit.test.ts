import { describe, expect, it } from "vitest";
import { differenceInCalendarUnit } from "./difference-in-calendar-unit.js";

describe("differenceInCalendarUnit", () => {
    it("matches every example", () => {
        expect(
            differenceInCalendarUnit({
                later: "2027-01-01T00:00:00Z",
                earlier: "2026-12-31T00:00:00Z",
                unit: "year",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(
            differenceInCalendarUnit({
                later: "2026-02-01T00:00:00Z",
                earlier: "2026-01-31T00:00:00Z",
                unit: "month",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(
            differenceInCalendarUnit({
                later: "2024-03-01T00:00:00Z",
                earlier: "2024-02-28T00:00:00Z",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBe(2);
    });

    it("counts weeks from weekStartsOn and a negative reverse", () => {
        expect(
            differenceInCalendarUnit({
                later: "2026-11-30T00:00:00Z",
                earlier: "2026-11-23T00:00:00Z",
                unit: "week",
                timeZone: "UTC",
                weekStartsOn: 1,
            }),
        ).toBe(1);
        expect(
            differenceInCalendarUnit({
                later: "2026-12-31T00:00:00Z",
                earlier: "2027-01-01T00:00:00Z",
                unit: "year",
                timeZone: "UTC",
            }),
        ).toBe(-1);
    });

    it("returns undefined for unusable values", () => {
        expect(
            differenceInCalendarUnit({
                later: "2024-02-30",
                earlier: "2026-01-01T00:00:00Z",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            differenceInCalendarUnit({
                later: "2027-01-01T00:00:00Z",
                earlier: "2026-12-31T00:00:00Z",
                unit: "year",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input dates", () => {
        const later = new Date("2027-01-01T00:00:00Z");
        const earlier = new Date("2026-12-31T00:00:00Z");
        const times = [later.getTime(), earlier.getTime()];

        expect(
            differenceInCalendarUnit({
                later,
                earlier,
                unit: "year",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect([later.getTime(), earlier.getTime()]).toEqual(times);
    });

    it("counts whole weeks across the day Samoa skipped", () => {
        expect(
            differenceInCalendarUnit({
                later: "2011-12-31T12:00:00+14:00",
                earlier: "2011-12-26T12:00:00-10:00",
                unit: "week",
                weekStartsOn: 5,
                timeZone: "Pacific/Apia",
            }),
        ).toBe(1);
    });

    it("counts quarter boundaries across a year", () => {
        expect(
            differenceInCalendarUnit({
                later: "2026-04-01",
                earlier: "2025-12-31",
                unit: "quarter",
                timeZone: "UTC",
            }),
        ).toBe(2);
    });
});
