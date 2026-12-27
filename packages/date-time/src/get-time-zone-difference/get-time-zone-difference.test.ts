import { describe, expect, it } from "vitest";
import { getTimeZoneDifference } from "./get-time-zone-difference.js";

describe("getTimeZoneDifference", () => {
    it("reports that Kolkata is 330 minutes ahead of UTC", () => {
        expect(
            getTimeZoneDifference({
                firstTimeZone: "Asia/Kolkata",
                secondTimeZone: "UTC",
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe(330);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "UTC",
                secondTimeZone: "Asia/Kolkata",
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe(-330);
    });

    it("is zero for one zone and changes New York at the spring-forward", () => {
        expect(
            getTimeZoneDifference({
                firstTimeZone: "UTC",
                secondTimeZone: "UTC",
                at: "2026-01-15T00:00:00Z",
            }),
        ).toBe(0);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "America/New_York",
                secondTimeZone: "UTC",
                at: "2024-03-10T06:59:59.000Z",
            }),
        ).toBe(-300);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "America/New_York",
                secondTimeZone: "UTC",
                at: "2024-03-10T07:00:00.000Z",
            }),
        ).toBe(-240);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "America/New_York",
                secondTimeZone: "Asia/Kolkata",
                at: "2026-01-15T00:00:00Z",
            }),
        ).toBe(-630);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "America/New_York",
                secondTimeZone: "UTC",
                at: "2024-01-15T12:00:00Z",
            }),
        ).toBe(-300);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "America/New_York",
                secondTimeZone: "UTC",
                at: "2024-07-15T12:00:00Z",
            }),
        ).toBe(-240);
    });

    it("returns undefined for an unknown zone or an instant that is not real", () => {
        expect(
            getTimeZoneDifference({
                firstTimeZone: "Mars/Base",
                secondTimeZone: "UTC",
                at: "2026-01-15T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getTimeZoneDifference({
                firstTimeZone: "UTC",
                secondTimeZone: "Mars/Base",
                at: "2026-01-15T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getTimeZoneDifference({
                firstTimeZone: "UTC",
                secondTimeZone: "UTC",
                at: "nope",
            }),
        ).toBeUndefined();
    });

    it("reads the current offsets when at is omitted", () => {
        expect(
            getTimeZoneDifference({
                firstTimeZone: "UTC",
                secondTimeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "+05:30",
                secondTimeZone: "UTC",
            }),
        ).toBe(330);
    });

    it("moves New York from 300 minutes behind UTC to 240 in July", () => {
        expect(
            getTimeZoneDifference({
                firstTimeZone: "America/New_York",
                secondTimeZone: "UTC",
                at: "2026-01-15T17:00:00Z",
            }),
        ).toBe(-300);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "America/New_York",
                secondTimeZone: "UTC",
                at: "2026-07-15T16:00:00Z",
            }),
        ).toBe(-240);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "Asia/Kolkata",
                secondTimeZone: "UTC",
                at: "2026-01-15T00:00:00Z",
            }),
        ).toBe(330);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "Asia/Kolkata",
                secondTimeZone: "UTC",
                at: "2026-07-15T00:00:00Z",
            }),
        ).toBe(330);
    });

    it("does not change a frozen arguments object or its Date", () => {
        const at = new Date("2026-01-01T00:00:00.000Z");
        const timeValue = at.getTime();
        const input = Object.freeze({
            firstTimeZone: "Asia/Kolkata",
            secondTimeZone: "UTC",
            at,
        });

        expect(getTimeZoneDifference(input)).toBe(330);
        expect(at.getTime()).toBe(timeValue);
    });

    it("reads a date-only at as a real date", () => {
        expect(
            getTimeZoneDifference({
                firstTimeZone: "Asia/Kolkata",
                secondTimeZone: "UTC",
                at: "2026-01-01",
            }),
        ).toBe(330);
        expect(
            getTimeZoneDifference({
                firstTimeZone: "Asia/Kolkata",
                secondTimeZone: "UTC",
                at: "2026-02-30",
            }),
        ).toBeUndefined();
    });
});
