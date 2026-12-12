import { describe, expect, it } from "vitest";
import { getNextBusinessHoursStart, isWithinBusinessHours } from "../index.js";

describe("getNextBusinessHoursStart", () => {
    it("returns the instant when it is open and otherwise the next 09:00", () => {
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T08:00:00Z",
                ...{
                    timeZone: "UTC",
                },
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T12:00:00Z",
                ...{
                    timeZone: "UTC",
                },
            })?.toISOString(),
        ).toBe("2026-11-26T12:00:00.000Z");
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T17:00:00Z",
                ...{
                    timeZone: "UTC",
                },
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T18:00:00Z",
                ...{
                    timeZone: "UTC",
                },
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
    });

    it("skips the weekend at a month end and a Friday evening", () => {
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-27T18:00:00Z",
                ...{
                    timeZone: "UTC",
                },
            })?.toISOString(),
        ).toBe("2026-11-30T09:00:00.000Z");
        expect(
            getNextBusinessHoursStart({
                date: "2026-01-30T18:00:00Z",
                ...{
                    timeZone: "UTC",
                },
            })?.toISOString(),
        ).toBe("2026-02-02T09:00:00.000Z");
    });

    it("opens at 09:00 local time in New York daylight time and in Kolkata", () => {
        expect(
            getNextBusinessHoursStart({
                date: "2026-03-09T12:00:00Z",
                ...{
                    timeZone: "America/New_York",
                },
            })?.toISOString(),
        ).toBe("2026-03-09T13:00:00.000Z");
        expect(
            getNextBusinessHoursStart({
                date: "2026-07-01T14:00:00Z",
                ...{
                    timeZone: "America/New_York",
                },
            })?.toISOString(),
        ).toBe("2026-07-01T14:00:00.000Z");
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T02:30:00Z",
                ...{
                    timeZone: "Asia/Kolkata",
                },
            })?.toISOString(),
        ).toBe("2026-11-26T03:30:00.000Z");
    });

    it("throws when the date is invalid or the calendar never opens", () => {
        expect(
            getNextBusinessHoursStart({ date: "nope", ...{ timeZone: "UTC" } }),
        ).toBeUndefined();
        expect(() =>
            getNextBusinessHoursStart({
                date: "2026-01-01T00:00:00Z",
                ...{
                    timeZone: "UTC",
                    workingDays: [],
                },
            }),
        ).toThrow(RangeError);
        expect(() =>
            getNextBusinessHoursStart({
                date: "2026-01-01T00:00:00Z",
                ...{
                    timeZone: "UTC",
                    workingDays: [],
                },
            }),
        ).toThrow(
            'getNextBusinessHoursStart: expected "workingDays" to contain a working day, but received none.',
        );
    });
});

const lunchBreakHours = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "17:00" },
];

describe("getNextBusinessHoursStart calendar rules", () => {
    it("moves from a lunch break to the afternoon range", () => {
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T12:30:00Z",
                businessHours: lunchBreakHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T13:00:00.000Z");
    });

    it("skips a holiday after the weekend", () => {
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-27T20:00:00Z",
                holidays: ["2026-11-30"],
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-01T09:00:00.000Z");
    });
});

describe("getNextBusinessHoursStart overnight ranges over a weekend", () => {
    it("returns Monday evening, not Monday midnight, when Sunday is closed", () => {
        const businessHours = [{ start: "22:00", end: "06:00" }];
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-28T12:00:00Z",
                businessHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-30T22:00:00.000Z");
        expect(
            isWithinBusinessHours({
                date: "2026-11-30T00:00:00Z",
                businessHours,
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("opens at midnight after a business evening when the range ends after midnight", () => {
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T12:00:00Z",
                businessHours: [{ start: "22:00", end: "06:00" }],
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T22:00:00.000Z");
    });

    it("does not open at midnight when the range ends exactly at midnight", () => {
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-24T00:00:00Z",
                businessHours: [{ start: "22:00", end: "00:00" }],
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-24T22:00:00.000Z");
    });
});

describe("getNextBusinessHoursStart with several ranges", () => {
    it.each([
        {
            scenario: "ranges listed in time order",
            businessHours: [
                { start: "09:00", end: "12:00" },
                { start: "13:00", end: "17:00" },
            ],
            date: "2026-11-26T06:00:00Z",
            expected: "2026-11-26T09:00:00.000Z",
        },
        {
            scenario: "ranges listed out of time order",
            businessHours: [
                { start: "13:00", end: "17:00" },
                { start: "09:00", end: "12:00" },
            ],
            date: "2026-11-26T06:00:00Z",
            expected: "2026-11-26T09:00:00.000Z",
        },
        {
            scenario: "a date between the ranges",
            businessHours: [
                { start: "09:00", end: "12:00" },
                { start: "13:00", end: "17:00" },
            ],
            date: "2026-11-26T12:30:00Z",
            expected: "2026-11-26T13:00:00.000Z",
        },
    ])(
        "picks the earliest opening for $scenario",
        ({ businessHours, date, expected }) => {
            expect(
                getNextBusinessHoursStart({
                    date,
                    businessHours,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe(expected);
        },
    );
});

describe("getNextBusinessHoursStart with no working weekday", () => {
    it("throws before the dates are read", () => {
        expect(() =>
            getNextBusinessHoursStart({
                ...{ date: "nope" },
                workingDays: [],
            } as never),
        ).toThrow(
            'getNextBusinessHoursStart: expected "workingDays" to contain a working day, but received none.',
        );
    });
});
