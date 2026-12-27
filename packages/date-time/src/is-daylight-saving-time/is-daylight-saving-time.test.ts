import { describe, expect, it } from "vitest";
import { isDaylightSavingTime } from "./is-daylight-saving-time.js";

describe("isDaylightSavingTime", () => {
    it("is false on 15 January and true on 15 July in New York", () => {
        expect(
            isDaylightSavingTime({
                date: "2026-01-15T00:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(false);
        expect(
            isDaylightSavingTime({
                date: "2026-01-15T17:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(false);
        expect(
            isDaylightSavingTime({
                date: "2026-07-15T00:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(true);
        expect(
            isDaylightSavingTime({
                date: "2026-07-15T16:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(true);
    });

    it("changes at the spring-forward instant and stays false where the offset does not", () => {
        expect(
            isDaylightSavingTime({
                date: "2024-03-10T06:59:59.000Z",
                timeZone: "America/New_York",
            }),
        ).toBe(false);
        expect(
            isDaylightSavingTime({
                date: "2024-03-10T07:00:00.000Z",
                timeZone: "America/New_York",
            }),
        ).toBe(true);
        expect(
            isDaylightSavingTime({
                date: "2026-07-15T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isDaylightSavingTime({
                date: "2026-07-15T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isDaylightSavingTime({
                date: "2026-07-15T12:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(false);
    });

    it("returns false for a date or zone that is not real", () => {
        expect(
            isDaylightSavingTime({
                date: "nope",
                timeZone: "America/New_York",
            }),
        ).toBe(false);
        expect(
            isDaylightSavingTime({
                date: "2026-07-15T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
        expect(isDaylightSavingTime("nope")).toBe(false);
    });

    it("accepts the date as a bare value", () => {
        expect(isDaylightSavingTime("2026-07-15T16:00:00Z")).toBe(
            isDaylightSavingTime({ date: "2026-07-15T16:00:00Z" }),
        );
    });

    it("uses the system zone when timeZone is omitted", () => {
        const date = "2026-07-15T16:00:00Z";
        const systemZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
        expect(isDaylightSavingTime({ date })).toBe(
            isDaylightSavingTime({ date, timeZone: systemZone }),
        );
        expect(isDaylightSavingTime(date)).toBe(
            isDaylightSavingTime({ date, timeZone: systemZone }),
        );
    });

    it("does not change a frozen arguments object or its Date", () => {
        const date = new Date("2026-07-15T16:00:00.000Z");
        const timeValue = date.getTime();
        const input = Object.freeze({
            date,
            timeZone: "America/New_York",
        });

        expect(isDaylightSavingTime(input)).toBe(true);
        expect(date.getTime()).toBe(timeValue);
    });

    it("reads a date-only string as midnight in the zone", () => {
        const timeZone = "America/New_York";

        expect(isDaylightSavingTime({ date: "2026-03-08", timeZone })).toBe(
            false,
        );
        expect(isDaylightSavingTime({ date: "2026-03-09", timeZone })).toBe(
            true,
        );
    });
});
