import { describe, expect, it } from "vitest";
import { roundToUnit } from "./round-to-unit.js";

describe("roundToUnit", () => {
    it("matches every example", () => {
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:30Z",
                unit: "minute",
                timeZone: "UTC",
                increment: 15,
            })?.toISOString(),
        ).toBe("2024-06-15T10:15:00.000Z");
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:00Z",
                unit: "minute",
                timeZone: "UTC",
                increment: 15,
                mode: "down",
            })?.toISOString(),
        ).toBe("2024-06-15T10:00:00.000Z");
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:00Z",
                unit: "minute",
                timeZone: "UTC",
                increment: 15,
                mode: "up",
            })?.toISOString(),
        ).toBe("2024-06-15T10:15:00.000Z");
    });

    it("moves a skipped hour boundary forward and keeps a repeated hour", () => {
        expect(
            roundToUnit({
                date: "2024-03-10T06:40:00Z",
                unit: "hour",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-10T07:00:00.000Z");
        expect(
            roundToUnit({
                date: "2024-11-03T06:20:00Z",
                unit: "hour",
                timeZone: "America/New_York",
                mode: "down",
            })?.toISOString(),
        ).toBe("2024-11-03T06:00:00.000Z");
    });

    it("returns undefined for an unusable increment, date, or zone", () => {
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:00Z",
                unit: "minute",
                timeZone: "UTC",
                increment: 7,
            }),
        ).toBeUndefined();
        expect(
            roundToUnit({
                date: "2024-02-30",
                unit: "minute",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:00Z",
                unit: "minute",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input date", () => {
        const date = new Date("2024-06-15T10:07:30Z");
        const time = date.getTime();

        expect(
            roundToUnit({
                date,
                unit: "minute",
                timeZone: "UTC",
                increment: 15,
            })?.toISOString(),
        ).toBe("2024-06-15T10:15:00.000Z");
        expect(date.getTime()).toBe(time);
    });

    it.each([
        ["Antarctica/Troll", "2024-03-31T01:00:00Z", "down", 2],
        ["Antarctica/Troll", "2024-03-31T00:30:00Z", "up", 2],
    ] as const)(
        "rounds into a gap of %s to the instant it ends",
        (timeZone, date, mode, increment) => {
            expect(
                roundToUnit({
                    date,
                    unit: "hour",
                    increment,
                    mode,
                    timeZone,
                })?.toISOString(),
            ).toBe("2024-03-31T01:00:00.000Z");
        },
    );

    it("does not round down past a date in a gap that starts after 00:00", () => {
        expect(
            roundToUnit({
                date: "2010-03-26T22:01:00Z",
                unit: "hour",
                mode: "down",
                timeZone: "Asia/Gaza",
            })?.toISOString(),
        ).toBe("2010-03-26T22:01:00.000Z");
    });

    it("measures the halfway point into a gap on the wall clock", () => {
        expect(
            roundToUnit({
                date: "2024-03-31T01:00:00Z",
                unit: "hour",
                increment: 2,
                timeZone: "Antarctica/Troll",
            })?.toISOString(),
        ).toBe("2024-03-31T02:00:00.000Z");
    });

    it.each([
        ["year", "2026-07-02T11:59:59Z", "2026-01-01T00:00:00.000Z"],
        ["year", "2026-07-02T12:00:00Z", "2027-01-01T00:00:00.000Z"],
        ["decade", "2024-12-31T00:00:00Z", "2020-01-01T00:00:00.000Z"],
        ["decade", "2025-02-01T00:00:00Z", "2030-01-01T00:00:00.000Z"],
    ] as const)("rounds to the nearest %s from %s", (unit, date, expected) => {
        expect(
            roundToUnit({ date, unit, timeZone: "UTC" })?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        ["2026-10-25T00:59:40Z", "minute", 1, "Europe/London", "01:00:00"],
        [
            "2026-11-01T05:59:59.600Z",
            "second",
            1,
            "America/New_York",
            "06:00:00",
        ],
        ["2026-11-01T05:53:00Z", "minute", 15, "America/New_York", "06:00:00"],
        ["2026-11-01T05:40:00Z", "hour", 1, "America/New_York", "06:00:00"],
        ["2026-11-01T06:40:00Z", "hour", 1, "America/New_York", "07:00:00"],
        ["2026-11-01T04:50:00Z", "hour", 2, "America/New_York", "04:00:00"],
        ["2026-04-04T14:50:00Z", "hour", 1, "Australia/Lord_Howe", "15:30:00"],
    ] as const)(
        "rounds %s to the nearest %s by %i in %s where the clock falls back",
        (date, unit, increment, timeZone, time) => {
            expect(
                roundToUnit({ date, unit, increment, timeZone })?.toISOString(),
            ).toBe(`${date.slice(0, 10)}T${time}.000Z`);
        },
    );

    it("rounds up to a step of two hours across a repeated hour", () => {
        expect(
            roundToUnit({
                date: "2026-11-01T04:50:00Z",
                unit: "hour",
                increment: 2,
                mode: "up",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-11-01T07:00:00.000Z");
    });
});
