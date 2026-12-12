import { describe, expect, it } from "vitest";
import {
    getIntervalDuration,
    listDatesInInterval,
    roundDuration,
    splitInterval,
} from "../index.js";

describe("duration rounding and interval stepping", () => {
    it("rounds 90 minutes to 2 hours and splits ten milliseconds into three pieces", () => {
        expect(
            roundDuration({
                duration: { minutes: 90 },
                smallestUnit: "hour",
            }),
        ).toEqual({
            hours: 2,
        });
        expect(
            roundDuration({
                duration: { minutes: 20 },
                smallestUnit: "hour",
                mode: "down",
            }),
        ).toEqual({});
        const pieces = splitInterval({
            start: new Date(0),
            end: new Date(10),
            step: { milliseconds: 4 },
        });
        expect(pieces).toEqual([
            { start: new Date(0), end: new Date(4) },
            { start: new Date(4), end: new Date(8) },
            { start: new Date(8), end: new Date(10) },
        ]);
        expect(
            getIntervalDuration({
                interval: { start: new Date(0), end: new Date(90 * 60 * 1000) },
            }),
        ).toEqual({ hours: 1, minutes: 30 });
        expect(
            listDatesInInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-03T00:00:00Z"),
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-01-01T00:00:00.000Z", "2026-01-02T00:00:00.000Z"]);
        expect(() =>
            splitInterval({
                start: new Date(0),
                end: new Date(10),
                step: { milliseconds: 0 },
            }),
        ).toThrow(RangeError);
    });
});

describe("roundDuration unusable input and unit shapes", () => {
    it("returns undefined when the duration is not usable", () => {
        expect(
            roundDuration({ duration: "nope" as never, smallestUnit: "hour" }),
        ).toBeUndefined();
    });

    it("throws a RangeError for an unknown mode", () => {
        expect(() =>
            roundDuration({
                duration: { minutes: 90 },
                smallestUnit: "hour",
                mode: "sideways" as never,
            }),
        ).toThrow(RangeError);
    });

    it("returns undefined when relativeTo is not a date", () => {
        expect(
            roundDuration({
                duration: { days: 1 },
                smallestUnit: "month",
                relativeTo: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("throws a RangeError for a calendar unit without relativeTo", () => {
        expect(() =>
            roundDuration({ duration: { days: 1 }, smallestUnit: "month" }),
        ).toThrow(RangeError);
    });

    it.each([
        {
            scenario: "weeks",
            duration: { days: 10 },
            smallestUnit: "week" as const,
            expected: { weeks: 1 },
        },
        {
            scenario: "days",
            duration: { hours: 40 },
            smallestUnit: "day" as const,
            expected: { days: 2 },
        },
        {
            scenario: "minutes",
            duration: { seconds: 100 },
            smallestUnit: "minute" as const,
            expected: { minutes: 2 },
        },
    ])("rounds to $scenario", ({ duration, smallestUnit, expected }) => {
        expect(roundDuration({ duration, smallestUnit })).toEqual(expected);
    });

    it("rounds to years and quarters from a start date", () => {
        const relativeTo = "2026-01-01T00:00:00Z";
        expect(
            roundDuration({
                duration: { months: 7 },
                smallestUnit: "year",
                relativeTo,
                timeZone: "UTC",
            }),
        ).toEqual({
            years: 1,
        });
        expect(
            roundDuration({
                duration: { months: 7 },
                smallestUnit: "quarter",
                relativeTo,
                timeZone: "UTC",
            }),
        ).toEqual({
            months: 6,
        });
    });
});

describe("roundDuration relativeTo without a time zone", () => {
    it("measures a calendar unit from the instant in the system zone", () => {
        expect(
            roundDuration({
                duration: { months: 7 },
                smallestUnit: "year",
                relativeTo: "2026-06-15T12:00:00Z",
            }),
        ).toEqual({ years: 1 });
    });
});

describe("roundDuration with relativeTo across a clock change", () => {
    const newYork = { relativeTo: "2026-03-08", timeZone: "America/New_York" };

    it("uses the real length of the day", () => {
        // 2026-03-08 has 23 hours in New York.
        expect(
            roundDuration({
                duration: { hours: 11.6 },
                smallestUnit: "day",
                ...newYork,
            }),
        ).toEqual({ days: 1 });
        expect(
            roundDuration({
                duration: { hours: 23 },
                smallestUnit: "day",
                mode: "down",
                ...newYork,
            }),
        ).toEqual({ days: 1 });
        expect(
            roundDuration({
                duration: { hours: 11 },
                smallestUnit: "day",
                ...newYork,
            }),
        ).toEqual({});
    });

    it("keeps 24 hours as a day when no clock change is near", () => {
        expect(
            roundDuration({
                duration: { hours: 36 },
                smallestUnit: "day",
                relativeTo: "2026-01-10",
                timeZone: "America/New_York",
            }),
        ).toEqual({ days: 2 });
        expect(
            roundDuration({
                duration: { hours: -36 },
                smallestUnit: "day",
                mode: "down",
                relativeTo: "2026-01-10",
                timeZone: "America/New_York",
            }),
        ).toEqual({ days: -1 });
    });
});

describe("roundDuration option checks", () => {
    it("checks timeZone without relativeTo, under its own name", () => {
        expect(() =>
            roundDuration({
                duration: { hours: 1 },
                smallestUnit: "hour",
                timeZone: "Mars/Base",
            }),
        ).toThrow(/^roundDuration: expected "timeZone"/);
    });

    it("rejects a calendar unit without relativeTo before reading the duration", () => {
        expect(() =>
            roundDuration({ duration: null as never, smallestUnit: "month" }),
        ).toThrow(RangeError);
    });
});
