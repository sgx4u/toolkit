import { describe, expect, it } from "vitest";
import { getNextOpeningTime } from "./get-next-opening-time.js";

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
        expect(
            getNextOpeningTime({
                date: "2026-11-26T12:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T09:00:00.000Z");
        expect(
            getNextOpeningTime({
                date: "2026-11-27T12:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T09:00:00.000Z");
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

    it("returns undefined for a date that is not real or a range that is not", () => {
        expect(
            getNextOpeningTime({
                date: "nope",
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextOpeningTime({
                date: "2026-11-26T08:00:00Z",
                schedule: { hours: { 4: [{ start: "25:00", end: "26:00" }] } },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextOpeningTime({
                date: "2026-11-26T08:00:00Z",
                schedule: thursdayHours,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            getNextOpeningTime({
                date: "2026-11-26T09:00:00Z",
                schedule: {
                    hours: {},
                    closures: [{ year: 2026, month: 2, day: 30 }],
                },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextOpeningTime({
                date: new Date(8.64e15),
                schedule: { hours: { 1: [{ start: "09:00", end: "17:00" }] } },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("uses the system zone when timeZone is omitted", () => {
        const date = "2026-11-26T12:00:00Z";
        const system = Intl.DateTimeFormat().resolvedOptions().timeZone;

        expect(
            getNextOpeningTime({
                date,
                schedule: thursdayHours,
            })?.toISOString(),
        ).toBe(
            getNextOpeningTime({
                date,
                schedule: thursdayHours,
                timeZone: system,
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

    it("joins ranges that meet at midnight", () => {
        expect(
            getNextOpeningTime({
                date: "2026-11-27T01:00:00Z",
                schedule: {
                    hours: {
                        4: [{ start: "20:00", end: "00:00" }],
                        5: [{ start: "00:00", end: "03:00" }],
                    },
                },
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

    it("finds an opening 392 days away and none 406 days away", () => {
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
    });

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2026-11-26T08:00:00Z"));
        const time = date.getTime();

        expect(
            getNextOpeningTime({
                date,
                schedule: thursdayHours,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(date.getTime()).toBe(time);
    });
});

describe("getNextOpeningTime undefined weekdays", () => {
    it("treats a weekday that is undefined as closed", () => {
        const schedule = {
            hours: {
                4: [{ start: "09:00", end: "17:00" }],
                // A caller without `exactOptionalPropertyTypes` can pass this.
                6: undefined as unknown as [],
            },
        };

        const result = getNextOpeningTime({
            date: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
            schedule,
        });

        expect(result?.toISOString()).toBe("2026-12-03T09:00:00.000Z");
    });
});
