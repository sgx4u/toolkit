import { describe, expect, it } from "vitest";
import { durationToMilliseconds } from "./duration-to-milliseconds.js";

describe("durationToMilliseconds", () => {
    it("converts clock durations from the bare duration or the arguments object", () => {
        expect(
            durationToMilliseconds({ duration: { hours: 1, minutes: 30 } }),
        ).toBe(5_400_000);
        expect(durationToMilliseconds({ hours: 1, minutes: 30 })).toBe(
            5_400_000,
        );
        expect(durationToMilliseconds({ months: 1 })).toBeUndefined();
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
    });

    it("returns undefined for an invalid duration", () => {
        expect(
            durationToMilliseconds({ duration: { hours: 1, minutes: -1 } }),
        ).toBeUndefined();
        expect(
            durationToMilliseconds({ hours: 1, minutes: -1 }),
        ).toBeUndefined();
    });

    it("returns undefined when relativeTo is not a date", () => {
        expect(
            durationToMilliseconds({
                duration: { months: 1 },
                relativeTo: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it.each([
        { duration: { hours: Number.MAX_VALUE } },
        { duration: { weeks: Number.MAX_VALUE } },
        { duration: { years: Number.MAX_VALUE }, relativeTo: "2026-01-01" },
    ])("returns undefined for %j", (options) => {
        expect(
            durationToMilliseconds({ ...options, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("returns undefined for an unusable time zone even without relativeTo", () => {
        expect(
            durationToMilliseconds({
                duration: { days: 1 },
                timeZone: "Nope/Zone",
            }),
        ).toBeUndefined();
    });

    it("does not change a frozen duration or a Date used as relativeTo", () => {
        const duration = Object.freeze({ hours: 1, minutes: 30 });
        const relativeTo = new Date("2026-01-01T00:00:00Z");
        const time = relativeTo.getTime();

        expect(durationToMilliseconds(duration)).toBe(5_400_000);
        expect(
            durationToMilliseconds({ duration, relativeTo, timeZone: "UTC" }),
        ).toBe(5_400_000);
        expect(duration).toEqual({ hours: 1, minutes: 30 });
        expect(relativeTo.getTime()).toBe(time);
    });

    it("gives a whole number for a decimal fraction of a second", () => {
        expect(durationToMilliseconds({ seconds: 1.001 })).toBe(1001);
        expect(
            durationToMilliseconds({
                duration: { seconds: 1.001 },
                relativeTo: 0,
            }),
        ).toBe(1001);
        expect(durationToMilliseconds({ seconds: 0.0015 })).toBe(1.5);
    });
});
