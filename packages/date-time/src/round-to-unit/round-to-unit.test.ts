import { describe, expect, it } from "vitest";
import { roundToUnit } from "../index.js";

describe("roundToUnit", () => {
    it("rounds halfway away from the earlier boundary", () => {
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:30Z",
                unit: "minute",
                ...{
                    timeZone: "UTC",
                    increment: 15,
                },
            })?.toISOString(),
        ).toBe("2024-06-15T10:15:00.000Z");
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:00Z",
                unit: "minute",
                ...{
                    timeZone: "UTC",
                    increment: 15,
                    mode: "down",
                },
            })?.toISOString(),
        ).toBe("2024-06-15T10:00:00.000Z");
        expect(() =>
            roundToUnit({
                date: "2024-06-15T10:00:00Z",
                unit: "minute",
                ...{
                    timeZone: "UTC",
                    increment: 7,
                },
            }),
        ).toThrow(RangeError);
    });
});

describe("roundToUnit invalid mode and date", () => {
    it("throws a RangeError for an unknown mode", () => {
        expect(() =>
            roundToUnit({
                date: "2024-06-15T10:07:30Z",
                unit: "minute",
                mode: "sideways" as never,
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it.each([
        {
            scenario: "down",
            mode: "down" as const,
            expected: "2024-06-15T10:07:00.000Z",
        },
        {
            scenario: "up",
            mode: "up" as const,
            expected: "2024-06-15T10:08:00.000Z",
        },
        {
            scenario: "nearest",
            mode: "nearest" as const,
            expected: "2024-06-15T10:08:00.000Z",
        },
    ])("rounds $scenario", ({ mode, expected }) => {
        expect(
            roundToUnit({
                date: "2024-06-15T10:07:30Z",
                unit: "minute",
                mode,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(expected);
    });

    it("returns undefined when the date is not usable", () => {
        expect(
            roundToUnit({ date: "nope", unit: "minute", timeZone: "UTC" }),
        ).toBeUndefined();
    });
});

describe("roundToUnit clock and calendar units", () => {
    it.each([
        {
            scenario: "an hour past the half",
            date: "2024-06-15T10:40:00Z",
            unit: "hour",
            expected: "2024-06-15T11:00:00.000Z",
        },
        {
            scenario: "an hour before the half",
            date: "2024-06-15T10:20:00Z",
            unit: "hour",
            expected: "2024-06-15T10:00:00.000Z",
        },
        {
            scenario: "an hour that rolls into the next day",
            date: "2024-06-15T23:40:00Z",
            unit: "hour",
            expected: "2024-06-16T00:00:00.000Z",
        },
        {
            scenario: "a minute past the half",
            date: "2024-06-15T10:07:40Z",
            unit: "minute",
            expected: "2024-06-15T10:08:00.000Z",
        },
        {
            scenario: "a minute that rolls into the next hour",
            date: "2024-06-15T10:59:40Z",
            unit: "minute",
            expected: "2024-06-15T11:00:00.000Z",
        },
        {
            scenario: "a second past the half",
            date: "2024-06-15T10:07:30.600Z",
            unit: "second",
            expected: "2024-06-15T10:07:31.000Z",
        },
        {
            scenario: "a second that rolls into the next minute",
            date: "2024-06-15T10:07:59.600Z",
            unit: "second",
            expected: "2024-06-15T10:08:00.000Z",
        },
        {
            scenario: "a millisecond already on the unit",
            date: "2024-06-15T10:07:30.604Z",
            unit: "millisecond",
            expected: "2024-06-15T10:07:30.604Z",
        },
        {
            scenario: "a day past noon",
            date: "2024-06-15T13:00:00Z",
            unit: "day",
            expected: "2024-06-16T00:00:00.000Z",
        },
        {
            scenario: "a day before noon",
            date: "2024-06-15T11:00:00Z",
            unit: "day",
            expected: "2024-06-15T00:00:00.000Z",
        },
        {
            scenario: "a day exactly at noon",
            date: "2024-06-15T12:00:00Z",
            unit: "day",
            expected: "2024-06-16T00:00:00.000Z",
        },
        {
            scenario: "a week early in the week",
            date: "2024-06-12T12:00:00Z",
            unit: "week",
            expected: "2024-06-10T00:00:00.000Z",
        },
        {
            scenario: "a week late in the week",
            date: "2024-06-14T12:00:00Z",
            unit: "week",
            expected: "2024-06-17T00:00:00.000Z",
        },
        {
            scenario: "a month late in the month",
            date: "2024-06-20T00:00:00Z",
            unit: "month",
            expected: "2024-07-01T00:00:00.000Z",
        },
        {
            scenario: "a month early in the month",
            date: "2024-06-10T00:00:00Z",
            unit: "month",
            expected: "2024-06-01T00:00:00.000Z",
        },
        {
            scenario: "a quarter early in the quarter",
            date: "2024-05-10T00:00:00Z",
            unit: "quarter",
            expected: "2024-04-01T00:00:00.000Z",
        },
        {
            scenario: "a quarter late in the quarter",
            date: "2024-06-10T00:00:00Z",
            unit: "quarter",
            expected: "2024-07-01T00:00:00.000Z",
        },
        {
            scenario: "a year late in the year",
            date: "2024-08-01T00:00:00Z",
            unit: "year",
            expected: "2025-01-01T00:00:00.000Z",
        },
        {
            scenario: "a year early in the year",
            date: "2024-03-01T00:00:00Z",
            unit: "year",
            expected: "2024-01-01T00:00:00.000Z",
        },
    ] as const)(
        "rounds $scenario to the nearest unit",
        ({ date, unit, expected }) => {
            expect(
                roundToUnit({ date, unit, timeZone: "UTC" })?.toISOString(),
            ).toBe(expected);
        },
    );

    it.each([
        {
            scenario: "down in the middle of an hour",
            date: "2024-06-15T10:40:00Z",
            mode: "down",
            expected: "2024-06-15T10:00:00.000Z",
        },
        {
            scenario: "up in the middle of an hour",
            date: "2024-06-15T10:20:00Z",
            mode: "up",
            expected: "2024-06-15T11:00:00.000Z",
        },
        {
            scenario: "up exactly on an hour",
            date: "2024-06-15T10:00:00Z",
            mode: "up",
            expected: "2024-06-15T10:00:00.000Z",
        },
    ] as const)("rounds $scenario", ({ date, mode, expected }) => {
        expect(
            roundToUnit({
                date,
                unit: "hour",
                mode,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        {
            scenario: "down on a day",
            unit: "day",
            mode: "down",
            date: "2024-06-15T13:00:00Z",
            expected: "2024-06-15T00:00:00.000Z",
        },
        {
            scenario: "up on a day",
            unit: "day",
            mode: "up",
            date: "2024-06-15T13:00:00Z",
            expected: "2024-06-16T00:00:00.000Z",
        },
        {
            scenario: "up exactly on a day",
            unit: "day",
            mode: "up",
            date: "2024-06-15T00:00:00Z",
            expected: "2024-06-15T00:00:00.000Z",
        },
    ] as const)("rounds $scenario", ({ date, unit, mode, expected }) => {
        expect(
            roundToUnit({ date, unit, mode, timeZone: "UTC" })?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        {
            scenario: "ten milliseconds below the half",
            date: "2024-06-15T10:07:30.604Z",
            unit: "millisecond",
            increment: 10,
            expected: "2024-06-15T10:07:30.600Z",
        },
        {
            scenario: "ten milliseconds exactly at the half",
            date: "2024-06-15T10:07:30.605Z",
            unit: "millisecond",
            increment: 10,
            expected: "2024-06-15T10:07:30.610Z",
        },
        {
            scenario: "five hundred milliseconds into the next second",
            date: "2024-06-15T10:07:30.900Z",
            unit: "millisecond",
            increment: 500,
            expected: "2024-06-15T10:07:31.000Z",
        },
        {
            scenario: "three-month steps",
            date: "2024-06-20T00:00:00Z",
            unit: "month",
            increment: 3,
            expected: "2024-07-01T00:00:00.000Z",
        },
    ] as const)(
        "rounds with an increment of $scenario",
        ({ date, unit, increment, expected }) => {
            expect(
                roundToUnit({
                    date,
                    unit,
                    increment,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe(expected);
        },
    );

    it.each([
        { scenario: "zero", increment: 0 },
        { scenario: "negative", increment: -1 },
        { scenario: "fractional", increment: 1.5 },
        { scenario: "not a divisor of sixty minutes", increment: 7 },
    ])(
        "throws a RangeError for an increment that is $scenario",
        ({ increment }) => {
            expect(() =>
                roundToUnit({
                    date: "2024-06-15T10:07:30Z",
                    unit: "minute",
                    increment,
                    timeZone: "UTC",
                }),
            ).toThrow(RangeError);
        },
    );
});

describe("roundToUnit decades and week starts", () => {
    it("rounds to the start of a decade", () => {
        const date = "2026-06-15T00:00:00Z";
        const round = (mode: "down" | "up" | "nearest") =>
            roundToUnit({
                date,
                unit: "decade",
                mode,
                timeZone: "UTC",
            })?.toISOString();
        expect(round("down")).toBe("2020-01-01T00:00:00.000Z");
        expect(round("up")).toBe("2030-01-01T00:00:00.000Z");
        expect(round("nearest")).toBe("2030-01-01T00:00:00.000Z");
    });

    it("rounds to the week that starts on the given weekday", () => {
        expect(
            roundToUnit({
                date: "2026-12-09T00:00:00Z",
                unit: "week",
                mode: "down",
                weekStartsOn: 7,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-06T00:00:00.000Z");
    });
});

describe("roundToUnit calendar increments", () => {
    it.each([
        { unit: "year", increment: 5, mode: "down", expected: "2025-01-01" },
        { unit: "year", increment: 5, mode: "up", expected: "2030-01-01" },
        { unit: "year", increment: 5, mode: "nearest", expected: "2025-01-01" },
        { unit: "decade", increment: 10, mode: "down", expected: "2000-01-01" },
        { unit: "quarter", increment: 2, mode: "up", expected: "2027-01-01" },
        { unit: "month", increment: 6, mode: "down", expected: "2026-07-01" },
    ] as const)(
        "rounds $mode to $increment of $unit",
        ({ unit, increment, mode, expected }) => {
            expect(
                roundToUnit({
                    date: "2026-08-15T00:00:00Z",
                    unit,
                    increment,
                    mode,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe(`${expected}T00:00:00.000Z`);
        },
    );

    it.each([
        { unit: "day", increment: 3 },
        { unit: "week", increment: 2 },
        { unit: "month", increment: 5 },
        { unit: "quarter", increment: 3 },
    ] as const)(
        "throws a RangeError for $increment of $unit, whose steps would not line up",
        ({ unit, increment }) => {
            expect(() =>
                roundToUnit({
                    date: "2026-08-15T00:00:00Z",
                    unit,
                    increment,
                    timeZone: "UTC",
                }),
            ).toThrow(RangeError);
        },
    );
});
