import { describe, expect, it } from "vitest";
import { getDayOfYear } from "./get-day-of-year.js";

describe("getDayOfYear", () => {
    it("matches every documented example", () => {
        expect(
            getDayOfYear({ date: "2024-01-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(1);
        expect(
            getDayOfYear({ date: "2024-03-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(61);
        expect(
            getDayOfYear({ date: "2023-03-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(60);
        expect(
            getDayOfYear({ date: "2024-12-31T00:00:00Z", timeZone: "UTC" }),
        ).toBe(366);
    });

    it("numbers a leap day and the last day of a common year", () => {
        expect(
            getDayOfYear({ date: "2024-02-29T00:00:00Z", timeZone: "UTC" }),
        ).toBe(60);
        expect(
            getDayOfYear({ date: "2023-12-31T00:00:00Z", timeZone: "UTC" }),
        ).toBe(365);
        expect(getDayOfYear("2024-01-01T00:00:00Z")).toBe(
            getDayOfYear({
                date: "2024-01-01T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("reads the wall-clock date across a zone offset", () => {
        expect(
            getDayOfYear({
                date: "2024-03-01T04:30:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(60);
        expect(
            getDayOfYear({
                date: "2024-03-01T05:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(61);
        expect(
            getDayOfYear({
                date: "2024-02-29T18:29:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(60);
        expect(
            getDayOfYear({
                date: "2024-02-29T18:30:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(61);
    });

    it("treats a date-only string as that calendar day in the zone", () => {
        expect(getDayOfYear({ date: "2024-02-29", timeZone: "UTC" })).toBe(60);
        expect(getDayOfYear({ date: "2024-12-31", timeZone: "UTC" })).toBe(366);
        expect(getDayOfYear("2024-02-29")).toBe(60);
    });

    it("returns undefined when the date or zone is not usable", () => {
        expect(getDayOfYear("nope")).toBeUndefined();
        expect(getDayOfYear(new Date(Number.NaN))).toBeUndefined();
        expect(
            getDayOfYear({
                date: "2024-03-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2024-03-01T00:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });

        expect(getDayOfYear(input)).toBe(61);
        expect(date.getTime()).toBe(time);
        expect(input).toEqual({ date, timeZone: "UTC" });
    });
});
