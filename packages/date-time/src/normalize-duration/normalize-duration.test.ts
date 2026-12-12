import { describe, expect, it } from "vitest";
import { normalizeDuration } from "../index.js";

describe("normalizeDuration", () => {
    it("carries 90 minutes into 1 hour and 30 minutes", () => {
        expect(normalizeDuration({ duration: { minutes: 90 } })).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(normalizeDuration({ duration: { hours: 26 } })).toEqual({
            days: 1,
            hours: 2,
        });
        expect(
            normalizeDuration({ duration: { months: 1, minutes: 90 } })?.months,
        ).toBe(1);
        expect(
            normalizeDuration({
                duration: { months: 1, days: 40 },
                relativeTo: "2026-01-31T00:00:00Z",
                timeZone: "UTC",
                largestUnit: "year",
            }),
        ).toEqual({ months: 2, days: 9 });
    });
});

describe("normalizeDuration unusable input and largest unit limits", () => {
    it("returns undefined when the duration is not usable", () => {
        expect(
            normalizeDuration({ duration: "nope" as never }),
        ).toBeUndefined();
    });

    it("throws a RangeError for an unknown largest unit", () => {
        expect(() =>
            normalizeDuration({
                duration: { minutes: 90 },
                largestUnit: "decade" as never,
            }),
        ).toThrow(RangeError);
    });

    it("returns undefined when relativeTo is not a date", () => {
        expect(
            normalizeDuration({
                duration: { months: 1 },
                relativeTo: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("does not carry hours into days when the largest unit is hours", () => {
        expect(
            normalizeDuration({
                duration: { hours: 30, minutes: 90 },
                largestUnit: "hour",
            }),
        ).toEqual({
            hours: 31,
            minutes: 30,
        });
    });

    it("carries milliseconds all the way up to days by default", () => {
        expect(
            normalizeDuration({ duration: { milliseconds: 90_061_001 } }),
        ).toEqual({
            days: 1,
            hours: 1,
            minutes: 1,
            seconds: 1,
            milliseconds: 1,
        });
    });
});

describe("normalizeDuration weeks", () => {
    it("carries days into weeks only when weeks are the largest unit", () => {
        expect(
            normalizeDuration({ duration: { days: 10 }, largestUnit: "week" }),
        ).toEqual({ weeks: 1, days: 3 });
        expect(
            normalizeDuration({
                duration: { hours: 200 },
                largestUnit: "week",
            }),
        ).toEqual({ weeks: 1, days: 1, hours: 8 });
        expect(normalizeDuration({ duration: { days: 10 } })).toEqual({
            days: 10,
        });
    });

    it("checks the unit before the duration", () => {
        expect(() =>
            normalizeDuration({
                duration: null as never,
                largestUnit: "decade" as never,
            }),
        ).toThrow(RangeError);
    });
});

describe("normalizeDuration without relativeTo and with options", () => {
    it("keeps days as days when the largest unit is a month or a year", () => {
        expect(
            normalizeDuration({ duration: { days: 40 }, largestUnit: "month" }),
        ).toEqual({ days: 40 });
        expect(
            normalizeDuration({
                duration: { hours: 200 },
                largestUnit: "year",
            }),
        ).toEqual({ days: 8, hours: 8 });
    });

    it("checks timeZone even without relativeTo, under its own name", () => {
        expect(() =>
            normalizeDuration({
                duration: null as never,
                timeZone: "Mars/Base",
            }),
        ).toThrow(/^normalizeDuration: expected "timeZone"/);
    });
});
