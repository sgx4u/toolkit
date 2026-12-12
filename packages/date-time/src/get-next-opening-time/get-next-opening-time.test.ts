import { describe, expect, it } from "vitest";
import {
    getLocalTimeZone,
    getNextClosingTime,
    getNextOpeningTime,
    isOpenAt,
} from "../index.js";

const thursdayHours = {
    hours: { 4: [{ start: "09:00", end: "17:00" }] },
};

describe("getNextOpeningTime", () => {
    it("returns the next Thursday opening", () => {
        expect(
            getNextOpeningTime({
                date: "2026-11-26T08:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
    });

    it("keeps an opening that starts now and skips a time already inside the range", () => {
        expect(
            getNextOpeningTime({
                date: "2026-11-26T09:00:00.000Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-26T09:00:00.001Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T09:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-26T17:00:00.000Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T09:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-25T12:00:00Z",
                schedule: {
                    ...thursdayHours,
                    closures: [{ year: 2026, month: 11, day: 26 }],
                },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T09:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-26T21:00:00Z",
                schedule: { hours: { 4: [{ start: "22:00", end: "02:00" }] } },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T22:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-26T12:00:00Z",
                schedule: { hours: {} },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for a date that is not real and throws for a range that is not", () => {
        expect(
            getNextOpeningTime({
                date: "nope",
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextOpeningTime({
                date: null as never,
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(() =>
            getNextOpeningTime({
                date: "2026-11-26T08:00:00Z",
                schedule: { hours: { 4: [{ start: "25:00", end: "26:00" }] } },
                timeZone: "UTC",
            }),
        ).toThrow(
            'getNextOpeningTime: expected "schedule.hours[4][0]" to be a range of HH:mm, but received an object.',
        );
    });

    it("uses the system zone when timeZone is omitted", () => {
        const date = "2026-11-26T12:00:00Z";
        expect(
            getNextOpeningTime({
                date,
                schedule: thursdayHours,
            })?.toISOString(),
        ).toBe(
            getNextOpeningTime({
                date,
                schedule: thursdayHours,
                timeZone: getLocalTimeZone(),
            })?.toISOString(),
        );
    });

    it("reads 09:00 in New York as 13:00 UTC in July and 14:00 UTC in November", () => {
        expect(
            getNextOpeningTime({
                date: "2026-07-16T12:00:00Z",
                schedule: thursdayHours,
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-07-16T13:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-26T13:00:00Z",
                schedule: thursdayHours,
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-11-26T14:00:00.000Z");
    });
});

describe("opening hours across midnight", () => {
    const allWeek = {
        hours: Object.fromEntries(
            [1, 2, 3, 4, 5, 6, 7].map((weekday) => [
                weekday,
                [{ start: "00:00", end: "00:00" }],
            ]),
        ),
    };

    it("treats a schedule open all week as one stretch that never closes", () => {
        expect(
            getNextClosingTime({
                date: "2026-11-26T12:00:00Z",
                schedule: allWeek,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextOpeningTime({
                date: "2026-11-26T12:00:00Z",
                schedule: allWeek,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("joins ranges that meet at midnight", () => {
        const schedule = {
            hours: {
                4: [{ start: "20:00", end: "00:00" }],
                5: [{ start: "00:00", end: "03:00" }],
            },
        };

        expect(
            getNextClosingTime({
                date: "2026-11-26T21:00:00Z",
                schedule,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T03:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-27T01:00:00Z",
                schedule,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T20:00:00.000Z");
    });

    it("opens exactly at a start and for a day with empty hours", () => {
        expect(
            getNextOpeningTime({
                date: "2026-11-26T09:00:00Z",
                schedule: {
                    hours: { 4: [{ start: "09:00", end: "17:00" }], 5: [] },
                },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
    });

    it.each([
        { scenario: "a null range", hours: { 4: [null] } },
        { scenario: "hours that are not an array", hours: { 4: "nope" } },
        { scenario: "an unknown weekday", hours: { 9: [] } },
    ])("throws a package error for $scenario", ({ hours }) => {
        expect(() =>
            getNextOpeningTime({
                date: "2026-11-26T09:00:00Z",
                schedule: { hours } as never,
                timeZone: "UTC",
            }),
        ).toThrow(/^getNextOpeningTime: expected "schedule\.hours\[/);
        expect(() => isOpenAtProbe({ hours } as never)).toThrow(
            /^isOpenAt: expected "schedule\.hours\[/,
        );
    });

    it("throws for junk closures and a missing schedule", () => {
        expect(() =>
            getNextOpeningTime({
                date: "2026-11-26T09:00:00Z",
                schedule: {
                    hours: {},
                    closures: [{ year: 2026, month: 2, day: 30 }],
                },
                timeZone: "UTC",
            }),
        ).toThrow(
            'getNextOpeningTime: expected "schedule.closures[0]" to be a real calendar date, but received an object.',
        );
        expect(() =>
            getNextOpeningTime({
                date: "2026-11-26T09:00:00Z",
                schedule: null as never,
                timeZone: "UTC",
            }),
        ).toThrow(TypeError);
    });
});

function isOpenAtProbe(schedule: never): boolean {
    return isOpenAt({
        date: "2026-11-26T09:00:00Z",
        schedule,
        timeZone: "UTC",
    });
}

describe("getNextOpeningTime and getNextClosingTime share one 400-day search", () => {
    const thursdays = (count: number) =>
        Array.from({ length: count }, (_, week) => {
            const date = new Date(Date.UTC(2026, 10, 26 + 7 * week));
            return {
                year: date.getUTCFullYear(),
                month: date.getUTCMonth() + 1,
                day: date.getUTCDate(),
            };
        });
    const schedule = (closedWeeks: number) => ({
        hours: { 4: [{ start: "09:00", end: "17:00" }] },
        closures: thursdays(closedWeeks),
    });

    it("finds an opening 392 days away and none 406 days away", () => {
        const date = "2026-11-25T12:00:00Z";

        expect(
            getNextOpeningTime({
                date,
                schedule: schedule(56),
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2027-12-23T09:00:00.000Z");
        expect(
            getNextOpeningTime({
                date,
                schedule: schedule(58),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextClosingTime({
                date,
                schedule: schedule(58),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextClosingTime({
                date,
                schedule: schedule(56),
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2027-12-23T17:00:00.000Z");
    });
});
