import { describe, expect, it } from "vitest";
import { getWeekOfYear } from "./get-week-of-year.js";

const iso = {
    timeZone: "UTC" as const,
    weekStartsOn: 1 as const,
    minimumDaysInFirstWeek: 4,
};

describe("getWeekOfYear", () => {
    it("matches every documented example", () => {
        expect(
            getWeekOfYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 4,
            }),
        ).toBe(1);
        expect(
            getWeekOfYear({ date: "2023-01-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(1);
        expect(
            getWeekOfYear({
                date: "2023-01-01T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 4,
            }),
        ).toBe(52);
        expect(
            getWeekOfYear({
                date: "2021-01-01T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 4,
            }),
        ).toBe(53);
    });

    it("puts 1 January 2021 in week 53 when week 1 needs four days", () => {
        expect(getWeekOfYear({ date: "2021-01-01T00:00:00Z", ...iso })).toBe(
            53,
        );
        expect(getWeekOfYear({ date: "2021-01-04T00:00:00Z", ...iso })).toBe(1);
        expect(getWeekOfYear({ date: "2020-12-31T00:00:00Z", ...iso })).toBe(
            53,
        );
        expect(
            getWeekOfYear({
                date: "2026-12-31T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 7,
                minimumDaysInFirstWeek: 1,
            }),
        ).toBeGreaterThan(0);
        expect(getWeekOfYear("2026-01-01T00:00:00Z")).toBe(
            getWeekOfYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("returns undefined for a minimum outside 1 through 7 or a date that is not real", () => {
        expect(
            getWeekOfYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                minimumDaysInFirstWeek: 0,
            }),
        ).toBeUndefined();
        expect(
            getWeekOfYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                minimumDaysInFirstWeek: 8,
            }),
        ).toBeUndefined();
        expect(
            getWeekOfYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                minimumDaysInFirstWeek: 1.5,
            }),
        ).toBeUndefined();
        expect(
            getWeekOfYear({ date: "nope", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getWeekOfYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("defaults the week start to Monday and the first week to one day", () => {
        const date = "2021-01-01T00:00:00Z";
        expect(getWeekOfYear({ date, timeZone: "UTC" })).toBe(1);
        expect(getWeekOfYear({ date, timeZone: "UTC" })).toBe(
            getWeekOfYear({
                date,
                timeZone: "UTC",
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 1,
            }),
        );
    });

    it("reads 04:00 UTC on 1 January 2024 as the previous ISO week in New York", () => {
        expect(getWeekOfYear({ date: "2024-01-01T04:00:00Z", ...iso })).toBe(1);
        expect(
            getWeekOfYear({
                date: "2024-01-01T04:00:00Z",
                ...iso,
                timeZone: "America/New_York",
            }),
        ).toBe(52);
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2026-01-01T00:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({ date, ...iso });

        expect(getWeekOfYear(input)).toBe(1);
        expect(date.getTime()).toBe(time);
    });
});
