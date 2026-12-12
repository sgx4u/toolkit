import { describe, expect, it } from "vitest";
import {
    compareDurations,
    durationToMilliseconds,
    millisecondsToDuration,
} from "../index.js";

describe("duration lengths", () => {
    it("converts clock durations and compares them", () => {
        expect(
            durationToMilliseconds({ duration: { hours: 1, minutes: 30 } }),
        ).toBe(5_400_000);
        expect(millisecondsToDuration({ milliseconds: 5_400_000 })).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(
            compareDurations({ first: { hours: 2 }, second: { minutes: 90 } }),
        ).toBe(1);
        expect(() =>
            durationToMilliseconds({ duration: { months: 1 } }),
        ).toThrow(RangeError);
        expect(
            durationToMilliseconds({
                duration: { months: 1 },
                relativeTo: "2026-01-31T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(
            Date.parse("2026-02-28T00:00:00Z") -
                Date.parse("2026-01-31T00:00:00Z"),
        );
    });

    it("keeps a fractional millisecond when relativeTo is set", () => {
        expect(
            durationToMilliseconds({
                duration: { milliseconds: 1.9 },
                relativeTo: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1.9);
        expect(
            compareDurations({
                first: { milliseconds: 1.9 },
                second: { milliseconds: 1 },
                relativeTo: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1);
    });

    it("returns undefined for an invalid duration", () => {
        expect(
            durationToMilliseconds({ duration: { hours: 1, minutes: -1 } }),
        ).toBeUndefined();
    });
});

describe("durationToMilliseconds relativeTo validation", () => {
    it("returns undefined when relativeTo is not a date", () => {
        expect(
            durationToMilliseconds({
                duration: { months: 1 },
                relativeTo: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("durationToMilliseconds past the largest number", () => {
    it.each([
        { duration: { hours: Number.MAX_VALUE } },
        { duration: { weeks: Number.MAX_VALUE } },
        { duration: { years: Number.MAX_VALUE }, relativeTo: "2026-01-01" },
    ])("returns undefined for %j", (options) => {
        expect(
            durationToMilliseconds({ ...options, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("rejects an unusable time zone even without relativeTo", () => {
        const timeZone = "Nope/Zone";
        expect(() =>
            durationToMilliseconds({ duration: { days: 1 }, timeZone }),
        ).toThrow(RangeError);
    });
});
