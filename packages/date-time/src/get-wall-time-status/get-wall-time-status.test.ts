import { describe, expect, it } from "vitest";
import {
    getNextTimeZoneTransition,
    getPreviousTimeZoneTransition,
    getTimeZoneTransitions,
    getWallTimeStatus,
} from "../index.js";

describe("time zone transitions", () => {
    it("finds the 2024 New York spring-forward and a skipped wall time", () => {
        expect(
            getWallTimeStatus({
                parts: { year: 2024, month: 3, day: 10, hour: 2, minute: 30 },
                timeZone: "America/New_York",
            }),
        ).toBe("skipped");
        expect(
            getWallTimeStatus({
                parts: { year: 2024, month: 11, day: 3, hour: 1, minute: 30 },
                timeZone: "America/New_York",
            }),
        ).toBe("repeated");
        expect(
            getWallTimeStatus({
                parts: { year: 2024, month: 6, day: 15, hour: 12 },
                timeZone: "America/New_York",
            }),
        ).toBe("valid");
        const transitions = getTimeZoneTransitions({
            interval: {
                start: new Date("2024-03-10T00:00:00Z"),
                end: new Date("2024-03-11T00:00:00Z"),
            },
            timeZone: "America/New_York",
        });
        expect(transitions?.[0]?.instant.toISOString()).toBe(
            "2024-03-10T07:00:00.000Z",
        );
        expect(transitions?.[0]?.offsetMinutesBefore).toBe(-300);
        expect(transitions?.[0]?.offsetMinutesAfter).toBe(-240);
        expect(
            getNextTimeZoneTransition({
                date: "2024-03-10T00:00:00Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2024-03-10T07:00:00.000Z");
        expect(
            getPreviousTimeZoneTransition({
                date: "2024-03-11T00:00:00Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2024-03-10T07:00:00.000Z");
        expect(
            getNextTimeZoneTransition({
                date: "2026-06-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBeUndefined();
    });
});

describe("getWallTimeStatus validation", () => {
    it.each([
        { scenario: "February 30", parts: { year: 2026, month: 2, day: 30 } },
        {
            scenario: "February 29 in a non-leap year",
            parts: { year: 2026, month: 2, day: 29 },
        },
        { scenario: "April 31", parts: { year: 2026, month: 4, day: 31 } },
        { scenario: "month 13", parts: { year: 2026, month: 13, day: 1 } },
        {
            scenario: "hour 25",
            parts: { year: 2026, month: 1, day: 1, hour: 25 },
        },
        {
            scenario: "a fractional day",
            parts: { year: 2026, month: 1, day: 1.5 },
        },
    ])("returns undefined for $scenario", ({ parts }) => {
        expect(getWallTimeStatus({ parts, timeZone: "UTC" })).toBeUndefined();
    });

    it("accepts February 29 in a leap year and defaults omitted fields", () => {
        expect(
            getWallTimeStatus({
                parts: { year: 2028, month: 2, day: 29 },
                timeZone: "UTC",
            }),
        ).toBe("valid");
        expect(
            getWallTimeStatus({
                parts: { year: 2026 },
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("valid");
    });

    it("reports a fixed offset as always valid and throws for an unknown zone", () => {
        expect(
            getWallTimeStatus({
                parts: { year: 2026, month: 3, day: 8, hour: 2, minute: 30 },
                timeZone: "+05:30",
            }),
        ).toBe("valid");
        expect(() =>
            getWallTimeStatus({ parts: { year: 2026 }, timeZone: "Not/AZone" }),
        ).toThrow(RangeError);
    });

    it("reports the first and last minute of a skipped hour and the edges of a repeated hour", () => {
        const skipped = (hour: number, minute: number) =>
            getWallTimeStatus({
                parts: { year: 2026, month: 3, day: 8, hour, minute },
                timeZone: "America/New_York",
            });
        const repeated = (hour: number, minute: number) =>
            getWallTimeStatus({
                parts: { year: 2026, month: 11, day: 1, hour, minute },
                timeZone: "America/New_York",
            });

        expect(skipped(1, 59)).toBe("valid");
        expect(skipped(2, 0)).toBe("skipped");
        expect(skipped(2, 59)).toBe("skipped");
        expect(skipped(3, 0)).toBe("valid");
        expect(repeated(0, 59)).toBe("valid");
        expect(repeated(1, 0)).toBe("repeated");
        expect(repeated(1, 59)).toBe("repeated");
        expect(repeated(2, 0)).toBe("valid");
    });
});

describe("getWallTimeStatus out-of-range year", () => {
    it("returns undefined for a year no instant can represent", () => {
        expect(
            getWallTimeStatus({ parts: { year: 300_000 }, timeZone: "UTC" }),
        ).toBeUndefined();
    });
});

describe("getWallTimeStatus unusable parts", () => {
    it.each([
        { scenario: "null", parts: null },
        { scenario: "an array", parts: [] },
        { scenario: "a string", parts: "2026-01-01" },
    ])("throws a TypeError when parts is $scenario", ({ parts }) => {
        expect(() =>
            getWallTimeStatus({ parts: parts as never, timeZone: "UTC" }),
        ).toThrow(TypeError);
    });

    it("returns undefined when parts has no year", () => {
        expect(
            getWallTimeStatus({
                parts: { month: 1 } as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});
