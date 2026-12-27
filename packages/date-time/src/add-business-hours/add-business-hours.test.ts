import { describe, expect, it } from "vitest";
import { addBusinessHours } from "./add-business-hours.js";

const lunchBreakHours = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "17:00" },
];

describe("addBusinessHours", () => {
    it("skips the weekend and counts only open time", () => {
        expect(
            addBusinessHours({
                date: "2026-11-26T16:00:00Z",
                duration: { hours: 2 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T10:00:00.000Z");
    });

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

    it("returns undefined for a bad date, a calendar unit, or no working day", () => {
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
                duration: { days: 1 },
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
        expect(
            addBusinessHours({
                date: "2026-11-26T12:00:00Z",
                duration: { hours: 1 },
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessHours({
                date: "2026-11-26T12:00:00Z",
                duration: { hours: -1 },
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it.each([
        {
            scenario: "stays inside one whole day",
            calendar: { businessHours: [], timeZone: "UTC" },
            date: "2026-11-26T12:00:00Z",
            hours: 5,
            expected: "2026-11-26T17:00:00.000Z",
        },
        {
            scenario: "moves into the next whole day",
            calendar: { businessHours: [], timeZone: "UTC" },
            date: "2026-11-26T12:00:00Z",
            hours: 20,
            expected: "2026-11-27T08:00:00.000Z",
        },
        {
            scenario: "skips a weekend going forward",
            calendar: { businessHours: [], timeZone: "UTC" },
            date: "2026-11-26T12:00:00Z",
            hours: 40,
            expected: "2026-11-30T04:00:00.000Z",
        },
        {
            scenario: "skips a weekend going backward",
            calendar: { businessHours: [], timeZone: "UTC" },
            date: "2026-11-30T04:00:00Z",
            hours: -8,
            expected: "2026-11-27T20:00:00.000Z",
        },
        {
            scenario: "crosses midnight into the tail of an overnight range",
            calendar: {
                businessHours: [{ start: "22:00", end: "06:00" }],
                timeZone: "UTC",
            },
            date: "2026-11-26T23:00:00Z",
            hours: 3,
            expected: "2026-11-27T02:00:00.000Z",
        },
        {
            scenario:
                "stops a Friday night range at midnight when Saturday is closed",
            calendar: {
                businessHours: [{ start: "22:00", end: "06:00" }],
                timeZone: "UTC",
            },
            date: "2026-11-27T23:00:00Z",
            hours: 3,
            expected: "2026-12-01T00:00:00.000Z",
        },
        {
            scenario: "goes backward across midnight in an overnight range",
            calendar: {
                businessHours: [{ start: "22:00", end: "06:00" }],
                timeZone: "UTC",
            },
            date: "2026-11-27T02:00:00Z",
            hours: -3,
            expected: "2026-11-26T23:00:00.000Z",
        },
        {
            scenario: "waits for the evening opening of an overnight range",
            calendar: {
                businessHours: [{ start: "22:00", end: "06:00" }],
                timeZone: "UTC",
            },
            date: "2026-11-26T12:00:00Z",
            hours: 1,
            expected: "2026-11-26T23:00:00.000Z",
        },
        {
            scenario: "waits through the weekend for Monday evening",
            calendar: {
                businessHours: [{ start: "22:00", end: "06:00" }],
                timeZone: "UTC",
            },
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

    it("moves 3700 working days without a false limit error", () => {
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
        "returns undefined when the move needs more than 25000 working days going $scenario",
        ({ hours }) => {
            expect(
                addBusinessHours({
                    date: "2026-11-23T12:00:00Z",
                    duration: { hours },
                    timeZone: "UTC",
                }),
            ).toBeUndefined();
        },
    );

    it("returns undefined when the answer is past either end of Date", () => {
        expect(
            addBusinessHours({
                date: new Date(8.64e15),
                duration: { hours: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessHours({
                date: new Date(-8.64e15),
                duration: { hours: -1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("finds the opening after a closure of forty days", () => {
        const holidays = Array.from(
            { length: 40 },
            (_, index) => new Date(Date.UTC(2026, 0, 1 + index)),
        );

        expect(
            addBusinessHours({
                date: "2026-01-01T00:00:00Z",
                duration: { hours: 1 },
                holidays,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-02-10T10:00:00.000Z");
    });

    it("counts only working days toward the limit, not the closed days between them", () => {
        expect(
            addBusinessHours({
                date: "2026-01-05T00:00:00Z",
                duration: { hours: 25_000 * 24 },
                businessHours: [],
                timeZone: "UTC",
            }),
        ).toBeInstanceOf(Date);
    });

    it("does not change a Date that is passed in", () => {
        const source = new Date("2026-11-26T12:00:00Z");
        const time = source.getTime();

        addBusinessHours({
            date: source,
            duration: { hours: 1 },
            timeZone: "UTC",
        });

        expect(source.getTime()).toBe(time);
    });
});
