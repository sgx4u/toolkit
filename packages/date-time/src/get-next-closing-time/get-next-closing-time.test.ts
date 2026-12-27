import { describe, expect, it } from "vitest";
import { getNextClosingTime } from "./get-next-closing-time.js";

const thursday = {
    hours: { 4: [{ start: "09:00", end: "17:00" }] },
} as const;

describe("getNextClosingTime", () => {
    it("closes the current open interval and the next one when shut", () => {
        expect(
            getNextClosingTime({
                date: "2026-11-26T12:00:00Z",
                schedule: thursday,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-26T08:00:00Z",
                schedule: thursday,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-25T12:00:00Z",
                schedule: thursday,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-26T17:00:00Z",
                schedule: thursday,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T17:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-26T18:00:00Z",
                schedule: thursday,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T17:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-26T23:00:00Z",
                schedule: { hours: { 4: [{ start: "22:00", end: "02:00" }] } },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T02:00:00.000Z");
    });

    it("skips a closure and a year-end Thursday still closes that day", () => {
        expect(
            getNextClosingTime({
                date: "2026-11-25T12:00:00Z",
                schedule: {
                    ...thursday,
                    closures: [{ year: 2026, month: 11, day: 26 }],
                },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T17:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-12-31T12:00:00Z",
                schedule: thursday,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-31T17:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-26T12:00:00Z",
                schedule: { hours: {} },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("closes at local time through the New York spring-forward and in Kolkata", () => {
        expect(
            getNextClosingTime({
                date: "2026-03-08T05:30:00Z",
                schedule: { hours: { 7: [{ start: "01:00", end: "04:00" }] } },
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-08T08:00:00.000Z");
        expect(
            getNextClosingTime({
                date: "2026-11-26T06:00:00Z",
                schedule: thursday,
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-26T11:30:00.000Z");
    });

    it("returns undefined for a bad date, range, or zone", () => {
        expect(
            getNextClosingTime({
                date: "nope",
                schedule: thursday,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextClosingTime({
                date: new Date(Number.NaN),
                schedule: thursday,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextClosingTime({
                date: "2026-11-26T12:00:00Z",
                schedule: { hours: { 4: [{ start: "25:00", end: "17:00" }] } },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextClosingTime({
                date: "2026-11-26T12:00:00Z",
                schedule: thursday,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            getNextClosingTime({
                date: new Date(8.64e15),
                schedule: { hours: { 1: [{ start: "09:00", end: "17:00" }] } },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("treats a schedule open all week as one stretch that never closes", () => {
        const allWeek = {
            hours: Object.fromEntries(
                [1, 2, 3, 4, 5, 6, 7].map((weekday) => [
                    weekday,
                    [{ start: "00:00", end: "00:00" }],
                ]),
            ),
        };

        expect(
            getNextClosingTime({
                date: "2026-11-26T12:00:00Z",
                schedule: allWeek,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("joins ranges that meet at midnight", () => {
        expect(
            getNextClosingTime({
                date: "2026-11-26T21:00:00Z",
                schedule: {
                    hours: {
                        4: [{ start: "20:00", end: "00:00" }],
                        5: [{ start: "00:00", end: "03:00" }],
                    },
                },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T03:00:00.000Z");
    });

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2026-11-26T12:00:00Z"));
        const time = date.getTime();

        expect(
            getNextClosingTime({
                date,
                schedule: thursday,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
        expect(date.getTime()).toBe(time);
    });
});

describe("getNextClosingTime undefined weekdays", () => {
    it("treats a weekday that is undefined as closed", () => {
        const schedule = {
            hours: {
                4: [{ start: "09:00", end: "17:00" }],
                // A caller without `exactOptionalPropertyTypes` can pass this.
                6: undefined as unknown as [],
            },
        };

        const result = getNextClosingTime({
            date: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
            schedule,
        });

        expect(result?.toISOString()).toBe("2026-11-26T17:00:00.000Z");
    });
});
