import { describe, expect, it } from "vitest";
import { getIsoWeek } from "./get-iso-week.js";

describe("getIsoWeek", () => {
    it("matches every documented example", () => {
        expect(
            getIsoWeek({ date: "2026-01-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(1);
        expect(
            getIsoWeek({ date: "2025-12-31T00:00:00Z", timeZone: "UTC" }),
        ).toBe(1);
        expect(
            getIsoWeek({ date: "2023-01-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(52);
        expect(
            getIsoWeek({ date: "2021-01-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(53);
    });

    it("numbers 2026-01-01 as week 1 and keeps a late December date in that week", () => {
        expect(
            getIsoWeek({ date: "2025-12-29T00:00:00Z", timeZone: "UTC" }),
        ).toBe(1);
        expect(
            getIsoWeek({ date: "2020-12-31T00:00:00Z", timeZone: "UTC" }),
        ).toBe(53);
        expect(getIsoWeek("2026-01-01T00:00:00Z")).toBe(
            getIsoWeek({
                date: "2026-01-01T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("changes week at local midnight in New York and Kolkata", () => {
        expect(
            getIsoWeek({
                date: "2024-12-30T04:59:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(52);
        expect(
            getIsoWeek({
                date: "2024-12-30T05:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(1);
        expect(
            getIsoWeek({
                date: "2024-12-29T18:29:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(52);
        expect(
            getIsoWeek({
                date: "2024-12-29T18:30:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(1);
    });

    it("reads a date-only string in the zone", () => {
        expect(getIsoWeek({ date: "2026-01-01", timeZone: "UTC" })).toBe(1);
        expect(getIsoWeek("2026-01-01")).toBe(1);
    });

    it("returns undefined when the date or zone is not usable", () => {
        expect(getIsoWeek("nope")).toBeUndefined();
        expect(getIsoWeek(new Date(Number.NaN))).toBeUndefined();
        expect(
            getIsoWeek({ date: "2026-01-01T00:00:00Z", timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2026-01-01T00:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });

        expect(getIsoWeek(input)).toBe(1);
        expect(date.getTime()).toBe(time);
    });
});
