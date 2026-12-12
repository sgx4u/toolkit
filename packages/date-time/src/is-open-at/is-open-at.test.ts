import { describe, expect, it } from "vitest";
import { getNextClosingTime, getNextOpeningTime, isOpenAt } from "../index.js";

const thursdayHours = {
    hours: { 4: [{ start: "09:00", end: "17:00" }] },
} as const;

describe("opening hours", () => {
    it("opens Thursday 09:00 to 17:00 and continues an overnight range", () => {
        expect(
            isOpenAt({
                date: "2026-11-26T12:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isOpenAt({
                date: "2026-11-26T18:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            getNextOpeningTime({
                date: "2026-11-26T08:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-26T12:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
        const overnight = {
            hours: { 4: [{ start: "22:00", end: "02:00" }] },
        };
        expect(
            isOpenAt({
                date: "2026-11-27T01:00:00Z",
                schedule: overnight,
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isOpenAt({
                date: "2026-11-27T01:00:00Z",
                schedule: {
                    ...overnight,
                    closures: [{ year: 2026, month: 11, day: 26 }],
                },
                timeZone: "UTC",
            }),
        ).toBe(false);
    });
});

describe("isOpenAt invalid date", () => {
    it("returns false when the date is not usable", () => {
        expect(
            isOpenAt({
                date: "nope",
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBe(false);
    });
});

describe("opening hours with several ranges, closures, and clock objects", () => {
    it("merges touching ranges into one open stretch", () => {
        const schedule = {
            hours: {
                4: [
                    { start: "09:00", end: "12:00" },
                    { start: "12:00", end: "17:00" },
                ],
            },
        } as const;
        expect(
            getNextClosingTime({
                date: "2026-11-26T10:00:00Z",
                schedule,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
    });

    it.each([
        {
            scenario: "before the first range",
            date: "2026-11-26T06:00:00Z",
            expected: "2026-11-26T09:00:00.000Z",
        },
        {
            scenario: "between the ranges",
            date: "2026-11-26T12:30:00Z",
            expected: "2026-11-26T13:00:00.000Z",
        },
    ])("finds the next opening $scenario", ({ date, expected }) => {
        const schedule = {
            hours: {
                4: [
                    { start: "09:00", end: "12:00" },
                    { start: "13:00", end: "17:00" },
                ],
            },
        } as const;
        expect(
            getNextOpeningTime({
                date,
                schedule,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(expected);
    });

    it("ends an overnight range at midnight when the next day is a closure", () => {
        const schedule = {
            hours: { 4: [{ start: "22:00", end: "06:00" }] },
            closures: [{ year: 2026, month: 11, day: 27 }],
        } as const;
        expect(
            isOpenAt({
                date: "2026-11-26T23:30:00Z",
                schedule,
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isOpenAt({
                date: "2026-11-27T01:00:00Z",
                schedule,
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("accepts clock objects as range bounds", () => {
        const schedule = {
            hours: {
                4: [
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
            },
        } as const;
        expect(
            isOpenAt({
                date: "2026-11-26T12:00:00Z",
                schedule,
                timeZone: "UTC",
            }),
        ).toBe(true);
    });
});

describe("isOpenAt with a schedule that is not valid", () => {
    it.each([
        [{ hours: null }, "schedule.hours"],
        [{ hours: [] }, "schedule.hours"],
        [{ hours: {}, closures: {} }, "schedule.closures"],
        [{ hours: {}, closures: [null] }, "schedule.closures[0]"],
    ])("rejects %j", (schedule, argumentName) => {
        const read = (): boolean | undefined =>
            isOpenAt({
                date: "2026-01-01T00:00:00Z",
                schedule: schedule as never,
                timeZone: "UTC",
            });

        expect(read).toThrow(TypeError);
        expect(read).toThrow(`"${argumentName}"`);
    });
});
