import { describe, expect, it } from "vitest";
import {
    addBusinessHours,
    differenceInBusinessDays,
    differenceInBusinessHours,
    getNextBusinessDay,
    getNextBusinessHoursStart,
    getPreviousBusinessDay,
    isWithinBusinessHours,
    listBusinessDaysInInterval,
} from "../index.js";

const utc = { timeZone: "UTC" };

describe("business hours", () => {
    it("skips the weekend and counts only open time", () => {
        expect(
            getNextBusinessDay({
                date: "2026-11-27T15:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2026-11-30T00:00:00.000Z");
        expect(
            getPreviousBusinessDay({
                date: "2026-11-30T15:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
        expect(
            differenceInBusinessDays({
                later: "2026-11-30T00:00:00Z",
                earlier: "2026-11-27T00:00:00Z",
                ...utc,
            }),
        ).toBe(1);
        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-27T00:00:00Z"),
                end: new Date("2026-11-30T00:00:00Z"),
                ...utc,
            }),
        )?.toHaveLength(1);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T12:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T17:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-28T12:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            getNextBusinessHoursStart({
                date: "2026-11-26T08:00:00Z",
                ...utc,
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            addBusinessHours({
                date: "2026-11-26T16:00:00Z",
                duration: { hours: 2 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T10:00:00.000Z");
        expect(
            differenceInBusinessHours({
                later: "2026-11-27T10:00:00Z",
                earlier: "2026-11-26T16:00:00Z",
                ...utc,
            }),
        ).toBe(2);
        expect(() =>
            addBusinessHours({
                date: "2026-11-26T12:00:00Z",
                duration: { days: 1 },
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it("returns undefined for a bad date or duration", () => {
        expect(
            addBusinessHours({
                date: "nope",
                duration: { hours: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessHours({
                date: "2026-11-26T12:00:00Z",
                duration: { hours: 1, extra: 1 } as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

const lunchBreakHours = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "17:00" },
];

describe("addBusinessHours calendar rules", () => {
    it.each([
        {
            scenario: "inside the working window",
            date: "2026-11-26T12:00:00Z",
            duration: { hours: 2 },
            expected: "2026-11-26T14:00:00.000Z",
        },
        {
            scenario: "from before opening, counting from 09:00",
            date: "2026-11-26T08:00:00Z",
            duration: { hours: 1 },
            expected: "2026-11-26T10:00:00.000Z",
        },
        {
            scenario: "ending exactly at closing time",
            date: "2026-11-26T09:00:00Z",
            duration: { hours: 8 },
            expected: "2026-11-26T17:00:00.000Z",
        },
        {
            scenario: "across a Friday evening into Monday",
            date: "2026-11-27T16:00:00Z",
            duration: { hours: 2 },
            expected: "2026-11-30T10:00:00.000Z",
        },
        {
            scenario: "from a Saturday, counting from Monday 09:00",
            date: "2026-11-28T12:00:00Z",
            duration: { hours: 1 },
            expected: "2026-11-30T10:00:00.000Z",
        },
        {
            scenario: "three full business days of hours",
            date: "2026-11-26T09:00:00Z",
            duration: { hours: 24 },
            expected: "2026-11-30T17:00:00.000Z",
        },
        {
            scenario: "minutes that cross closing time",
            date: "2026-11-26T16:30:00Z",
            duration: { minutes: 60 },
            expected: "2026-11-27T09:30:00.000Z",
        },
        {
            scenario: "mixed hours, minutes and seconds",
            date: "2026-11-26T12:00:00Z",
            duration: { hours: 1, minutes: 30, seconds: 15 },
            expected: "2026-11-26T13:30:15.000Z",
        },
        {
            scenario: "a negative duration inside the window",
            date: "2026-11-26T12:00:00Z",
            duration: { hours: -2 },
            expected: "2026-11-26T10:00:00.000Z",
        },
        {
            scenario: "a negative duration back across the previous evening",
            date: "2026-11-27T10:00:00Z",
            duration: { hours: -2 },
            expected: "2026-11-26T16:00:00.000Z",
        },
        {
            scenario: "a negative duration back across a weekend",
            date: "2026-11-30T10:00:00Z",
            duration: { hours: -2 },
            expected: "2026-11-27T16:00:00.000Z",
        },
        {
            scenario: "a zero duration inside the window",
            date: "2026-11-26T12:00:00Z",
            duration: { hours: 0 },
            expected: "2026-11-26T12:00:00.000Z",
        },
        {
            scenario: "a zero duration outside the window, left unchanged",
            date: "2026-11-28T12:00:00Z",
            duration: { hours: 0 },
            expected: "2026-11-28T12:00:00.000Z",
        },
    ])("adds time $scenario", ({ date, duration, expected }) => {
        expect(
            addBusinessHours({
                date,
                duration,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(expected);
    });

    it("skips a lunch break made of two business-hour ranges", () => {
        expect(
            addBusinessHours({
                date: "2026-11-26T11:00:00Z",
                duration: { hours: 2 },
                businessHours: lunchBreakHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T14:00:00.000Z");
    });

    it("skips a holiday given as a date or as a named holiday", () => {
        for (const holidays of [
            ["2026-11-27"],
            [{ date: "2026-11-27", name: "Day after Thanksgiving" }],
        ]) {
            expect(
                addBusinessHours({
                    date: "2026-11-26T16:00:00Z",
                    duration: { hours: 2 },
                    holidays,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2026-11-30T10:00:00.000Z");
        }
    });

    it("uses custom working days", () => {
        expect(
            addBusinessHours({
                date: "2026-11-29T10:00:00Z",
                duration: { hours: 1 },
                workingDays: [7],
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-29T11:00:00.000Z");
    });

    it("counts business hours on the wall clock of the time zone", () => {
        expect(
            addBusinessHours({
                date: "2026-07-01T20:30:00Z",
                duration: { hours: 1 },
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-07-02T13:30:00.000Z");
    });

    it("does not change a Date that is passed in", () => {
        const source = new Date("2026-11-26T12:00:00Z");

        addBusinessHours({
            date: source,
            duration: { hours: 1 },
            timeZone: "UTC",
        });

        expect(source.toISOString()).toBe("2026-11-26T12:00:00.000Z");
    });

    it("throws a RangeError when no day is ever a business day", () => {
        expect(() =>
            addBusinessHours({
                date: "2026-11-26T12:00:00Z",
                duration: { hours: 1 },
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });
});

describe("addBusinessHours whole-day and overnight calendars", () => {
    const wholeDay = { businessHours: [], timeZone: "UTC" };
    const overnight = {
        businessHours: [{ start: "22:00", end: "06:00" }],
        timeZone: "UTC",
    };

    it.each([
        {
            scenario: "stays inside one whole day",
            calendar: wholeDay,
            date: "2026-11-26T12:00:00Z",
            hours: 5,
            expected: "2026-11-26T17:00:00.000Z",
        },
        {
            scenario: "moves into the next whole day",
            calendar: wholeDay,
            date: "2026-11-26T12:00:00Z",
            hours: 20,
            expected: "2026-11-27T08:00:00.000Z",
        },
        {
            scenario: "skips a weekend going forward",
            calendar: wholeDay,
            date: "2026-11-26T12:00:00Z",
            hours: 40,
            expected: "2026-11-30T04:00:00.000Z",
        },
        {
            scenario: "skips a weekend going backward",
            calendar: wholeDay,
            date: "2026-11-30T04:00:00Z",
            hours: -8,
            expected: "2026-11-27T20:00:00.000Z",
        },
        {
            scenario: "crosses midnight into the tail of an overnight range",
            calendar: overnight,
            date: "2026-11-26T23:00:00Z",
            hours: 3,
            expected: "2026-11-27T02:00:00.000Z",
        },
        {
            scenario:
                "stops a Friday night range at midnight when Saturday is closed",
            calendar: overnight,
            date: "2026-11-27T23:00:00Z",
            hours: 3,
            expected: "2026-12-01T00:00:00.000Z",
        },
        {
            scenario: "goes backward across midnight in an overnight range",
            calendar: overnight,
            date: "2026-11-27T02:00:00Z",
            hours: -3,
            expected: "2026-11-26T23:00:00.000Z",
        },
        {
            scenario: "waits for the evening opening of an overnight range",
            calendar: overnight,
            date: "2026-11-26T12:00:00Z",
            hours: 1,
            expected: "2026-11-26T23:00:00.000Z",
        },
        {
            scenario: "waits through the weekend for Monday evening",
            calendar: overnight,
            date: "2026-11-28T12:00:00Z",
            hours: 1,
            expected: "2026-11-30T23:00:00.000Z",
        },
    ])("$scenario", ({ calendar, date, hours, expected }) => {
        expect(
            addBusinessHours({
                date,
                duration: { hours },
                ...calendar,
            })?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        { scenario: "forward", hours: 1 },
        { scenario: "backward", hours: -1 },
    ])("throws when no day is a working day going $scenario", ({ hours }) => {
        expect(() =>
            addBusinessHours({
                date: "2026-11-26T12:00:00Z",
                duration: { hours },
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it("moves 3700 working days without a false limit error", () => {
        // 3700 weekdays of eight hours from Monday 2026-11-23 12:00 UTC.
        expect(
            addBusinessHours({
                date: "2026-11-23T12:00:00Z",
                duration: { hours: 8 * 3700 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2041-01-28T12:00:00.000Z");
    });

    it.each([
        { scenario: "forward", hours: 8 * 30_000 },
        { scenario: "backward", hours: -8 * 30_000 },
        { scenario: "far past the range of Date", hours: 1e12 },
    ])(
        "throws at once when the move needs more than 25000 working days going $scenario",
        ({ hours }) => {
            const started = performance.now();

            expect(() =>
                addBusinessHours({
                    date: "2026-11-23T12:00:00Z",
                    duration: { hours },
                    timeZone: "UTC",
                }),
            ).toThrow(
                "addBusinessHours: expected the move to end within 25000 working days of the start, but it does not.",
            );
            expect(performance.now() - started).toBeLessThan(100);
        },
    );
});

describe("business calendar validation through isWithinBusinessHours", () => {
    const thursdayMorning = "2026-11-26T10:00:00Z";

    it("throws a TypeError when businessHours is not an array", () => {
        expect(() =>
            isWithinBusinessHours({
                date: thursdayMorning,
                businessHours: "nope" as never,
                timeZone: "UTC",
            }),
        ).toThrow(TypeError);
    });

    it.each([
        { scenario: "a missing start", range: { end: "17:00" } },
        { scenario: "a missing end", range: { start: "09:00" } },
        {
            scenario: "an unreadable start",
            range: { start: "nope", end: "17:00" },
        },
    ])("throws a RangeError for a range with $scenario", ({ range }) => {
        expect(() =>
            isWithinBusinessHours({
                date: thursdayMorning,
                businessHours: [range as never],
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it("accepts clock objects as range bounds", () => {
        expect(
            isWithinBusinessHours({
                date: thursdayMorning,
                businessHours: [
                    {
                        start: {
                            hour: 9,
                            minute: 0,
                            second: 0,
                            millisecond: 0,
                        },
                        end: { hour: 17, minute: 0, second: 0, millisecond: 0 },
                    },
                ],
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("throws a TypeError when holidays is not an array", () => {
        expect(() =>
            isWithinBusinessHours({
                date: thursdayMorning,
                holidays: "nope" as never,
                timeZone: "UTC",
            }),
        ).toThrow(TypeError);
    });
});

describe("addBusinessHours with no working weekday", () => {
    it("throws before the dates are read", () => {
        expect(() =>
            addBusinessHours({
                ...{ date: "nope", duration: { hours: 1 } },
                workingDays: [],
            } as never),
        ).toThrow(
            'addBusinessHours: expected "workingDays" to contain a working day, but received none.',
        );
    });
});
