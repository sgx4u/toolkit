import { describe, expect, it } from "vitest";
import { getWeekOfMonth } from "./get-week-of-month.js";

describe("getWeekOfMonth", () => {
    it("matches every documented example", () => {
        expect(
            getWeekOfMonth({ date: "2026-11-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(1);
        expect(
            getWeekOfMonth({ date: "2026-11-26T00:00:00Z", timeZone: "UTC" }),
        ).toBe(5);
        expect(
            getWeekOfMonth({
                date: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 7,
            }),
        ).toBe(4);
        expect(
            getWeekOfMonth({ date: "2026-03-31T00:00:00Z", timeZone: "UTC" }),
        ).toBe(6);
    });

    it("starts every month at week 1 and can reach week 6", () => {
        expect(
            getWeekOfMonth({ date: "2026-02-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe(1);
        expect(
            getWeekOfMonth({ date: "2026-02-02T00:00:00Z", timeZone: "UTC" }),
        ).toBe(2);
        expect(getWeekOfMonth("2026-11-26T00:00:00Z")).toBe(
            getWeekOfMonth({
                date: "2026-11-26T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("returns undefined for a date or zone that is not usable", () => {
        expect(
            getWeekOfMonth({ date: "nope", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getWeekOfMonth({
                date: "2026-11-26T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("starts the week on Monday by default", () => {
        const date = "2026-11-26T00:00:00Z";
        expect(getWeekOfMonth({ date, timeZone: "UTC" })).toBe(
            getWeekOfMonth({ date, timeZone: "UTC", weekStartsOn: 1 }),
        );
    });

    it("reads the New York calendar day before UTC midnight", () => {
        expect(
            getWeekOfMonth({ date: "2024-03-11T03:30:00Z", timeZone: "UTC" }),
        ).toBe(3);
        expect(
            getWeekOfMonth({
                date: "2024-03-11T03:30:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(2);
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2026-11-26T00:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });

        expect(getWeekOfMonth(input)).toBe(5);
        expect(date.getTime()).toBe(time);
    });
});
