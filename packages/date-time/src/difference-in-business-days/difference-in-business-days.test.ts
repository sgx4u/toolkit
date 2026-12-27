import { describe, expect, it } from "vitest";
import { differenceInBusinessDays } from "./difference-in-business-days.js";

describe("differenceInBusinessDays", () => {
    it("counts weekdays in a half-open range and skips the default weekend", () => {
        expect(
            differenceInBusinessDays({
                later: "2026-11-30T00:00:00Z",
                earlier: "2026-11-27T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(
            differenceInBusinessDays({
                later: "2026-11-30T00:00:00Z",
                earlier: "2026-11-28T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            differenceInBusinessDays({
                later: "2026-11-27T00:00:00Z",
                earlier: "2026-11-30T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(-1);
    });

    it("includes a Thursday leap day and the last weekday of the year", () => {
        expect(
            differenceInBusinessDays({
                later: "2024-03-01T00:00:00Z",
                earlier: "2024-02-28T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(2);
        expect(
            differenceInBusinessDays({
                later: "2025-01-01T00:00:00Z",
                earlier: "2024-12-31T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(
            differenceInBusinessDays({
                later: "2025-01-02T00:00:00Z",
                earlier: "2024-12-31T00:00:00Z",
                timeZone: "UTC",
                holidays: ["2024-12-31"],
            }),
        ).toBe(1);
    });

    it("counts Eastern calendar days across the spring-forward weekend", () => {
        expect(
            differenceInBusinessDays({
                later: "2024-03-11T04:30:00Z",
                earlier: "2024-03-08T04:30:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(2);
    });

    it("counts no business day between a date and itself", () => {
        const date = "2026-01-05T10:00:00Z";

        expect(
            differenceInBusinessDays({
                earlier: date,
                later: date,
                timeZone: "UTC",
            }),
        ).toBe(0);
    });

    it("leaves a skipped zone day out of the count", () => {
        expect(
            differenceInBusinessDays({
                earlier: "2011-12-29T12:00:00-10:00",
                later: "2012-01-03T12:00:00+14:00",
                timeZone: "Pacific/Apia",
            }),
        ).toBe(2);
    });

    it("returns undefined when the calendar has no business day or a date is bad", () => {
        expect(
            differenceInBusinessDays({
                later: "2031-01-01T00:00:00Z",
                earlier: "2020-01-01T00:00:00Z",
                timeZone: "UTC",
                workingDays: [],
            }),
        ).toBeUndefined();
        expect(
            differenceInBusinessDays({
                later: "nope",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            differenceInBusinessDays({
                later: "2026-01-02T00:00:00Z",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not change frozen dates", () => {
        const later = Object.freeze(new Date("2026-11-30T00:00:00Z"));
        const earlier = Object.freeze(new Date("2026-11-27T00:00:00Z"));
        const laterTime = later.getTime();
        const earlierTime = earlier.getTime();

        expect(
            differenceInBusinessDays({
                later,
                earlier,
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(later.getTime()).toBe(laterTime);
        expect(earlier.getTime()).toBe(earlierTime);
    });
});
