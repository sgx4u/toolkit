import { describe, expect, it } from "vitest";
import { getHoliday } from "../index.js";

const independenceDay = [
    {
        name: "Independence Day",
        date: { kind: "fixed" as const, month: 7, day: 4 },
        observed: "nearest-weekday" as const,
    },
];

describe("getHoliday", () => {
    it("matches the original date and, by default, the observed substitute", () => {
        expect(
            getHoliday({
                date: "2020-07-04T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
            })?.name,
        ).toBe("Independence Day");
        expect(
            getHoliday({
                date: "2020-07-03T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
            }),
        ).toMatchObject({
            name: "Independence Day",
            type: "public",
            date: { year: 2020, month: 7, day: 4 },
            observedDate: { year: 2020, month: 7, day: 3 },
        });
        expect(
            getHoliday({
                date: "2020-07-03T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
                matchObservedDate: false,
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2020-07-05T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("matches a leap day and the New Year on either side of midnight", () => {
        expect(
            getHoliday({
                date: "2024-02-29T00:00:00Z",
                rules: [
                    {
                        name: "Leap Day",
                        date: { kind: "fixed", month: 2, day: 29 },
                    },
                ],
                timeZone: "UTC",
            })?.name,
        ).toBe("Leap Day");
        const newYear = [
            {
                name: "New Year",
                date: { kind: "fixed" as const, month: 1, day: 1 },
            },
        ];
        expect(
            getHoliday({
                date: "2019-12-31T00:00:00Z",
                rules: newYear,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2020-01-01T00:00:00Z",
                rules: newYear,
                timeZone: "UTC",
            })?.name,
        ).toBe("New Year");
    });

    it("uses the calendar day in New York and Kolkata", () => {
        expect(
            getHoliday({
                date: "2020-07-04T03:30:00Z",
                rules: independenceDay,
                timeZone: "America/New_York",
            })?.name,
        ).toBe("Independence Day");
        expect(
            getHoliday({
                date: "2020-07-04T03:30:00Z",
                rules: independenceDay,
                timeZone: "America/New_York",
                matchObservedDate: false,
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2020-07-03T18:30:00Z",
                rules: independenceDay,
                timeZone: "Asia/Kolkata",
            })?.date,
        ).toEqual({ year: 2020, month: 7, day: 4 });
        expect(
            getHoliday({
                date: "2020-07-03T18:29:00Z",
                rules: independenceDay,
                timeZone: "Asia/Kolkata",
            })?.observedDate,
        ).toEqual({ year: 2020, month: 7, day: 3 });
    });

    it("throws when rules is not an array and returns undefined when the date is not real", () => {
        expect(() =>
            getHoliday({
                date: "2020-07-04T00:00:00Z",
                rules: {} as never,
            }),
        ).toThrow(TypeError);
        expect(
            getHoliday({ date: "nope", rules: independenceDay }),
        ).toBeUndefined();
    });
});

describe("getHoliday observed days in the neighbouring year", () => {
    const newYear = [
        {
            name: "New Year's Day",
            date: { kind: "fixed" as const, month: 1, day: 1 },
            observed: "nearest-weekday" as const,
        },
    ];

    it("finds 2021-12-31 for New Year's Day 2022", () => {
        expect(
            getHoliday({
                date: "2021-12-31",
                rules: newYear,
                timeZone: "UTC",
            }),
        ).toMatchObject({
            name: "New Year's Day",
            date: { year: 2022, month: 1, day: 1 },
            observedDate: { year: 2021, month: 12, day: 31 },
        });
        expect(
            getHoliday({
                date: "2021-12-31",
                rules: newYear,
                timeZone: "UTC",
                matchObservedDate: false,
            }),
        ).toBeUndefined();
    });

    it("finds a next-weekday substitute that falls in the next year", () => {
        expect(
            getHoliday({
                date: "2023-01-02",
                rules: [
                    {
                        name: "New Year's Eve",
                        date: { kind: "fixed", month: 12, day: 31 },
                        observed: "next-weekday",
                    },
                ],
                timeZone: "UTC",
            })?.name,
        ).toBe("New Year's Eve");
    });
});

describe("getHoliday rule checks", () => {
    const rule = (date: unknown): never => [{ name: "x", date }] as never;

    it.each([
        { scenario: "a null rule", rules: [null], error: TypeError },
        {
            scenario: "a rule without a date",
            rules: [{ name: "x" }],
            error: TypeError,
        },
        {
            scenario: "30 February",
            rules: rule({ kind: "fixed", month: 2, day: 30 }),
            error: RangeError,
        },
        {
            scenario: "month 13",
            rules: rule({ kind: "fixed", month: 13, day: 1 }),
            error: RangeError,
        },
        {
            scenario: "an unknown kind",
            rules: rule({ kind: "lunar" }),
            error: RangeError,
        },
        {
            scenario: "weekday 9",
            rules: rule({
                kind: "nth-weekday",
                month: 1,
                weekday: 9,
                occurrence: 1,
            }),
            error: RangeError,
        },
        {
            scenario: "an unknown calendar",
            rules: rule({
                kind: "intl-calendar",
                calendar: "nope",
                month: 1,
                day: 1,
            }),
            error: RangeError,
        },
        {
            scenario: "a table date that is not real",
            rules: rule({
                kind: "year-table",
                dates: { 2026: { year: 2026, month: 2, day: 30 } },
            }),
            error: RangeError,
        },
    ])("throws a package error for $scenario", ({ rules, error }) => {
        expect(() =>
            getHoliday({
                date: "2026-01-01",
                rules: rules as never,
                timeZone: "UTC",
            }),
        ).toThrow(error);
        expect(() =>
            getHoliday({
                date: "2026-01-01",
                rules: rules as never,
                timeZone: "UTC",
            }),
        ).toThrow(/^getHoliday: expected "rules\[0\]/);
    });

    it("skips 29 February in a year that has none", () => {
        const leapDay = [
            {
                name: "Leap",
                date: { kind: "fixed" as const, month: 2, day: 29 },
            },
        ];

        expect(
            getHoliday({ date: "2023-03-01", rules: leapDay, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getHoliday({ date: "2024-02-29", rules: leapDay, timeZone: "UTC" })
                ?.name,
        ).toBe("Leap");
    });
});
