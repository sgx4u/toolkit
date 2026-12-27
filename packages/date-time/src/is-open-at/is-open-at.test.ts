import { describe, expect, it } from "vitest";
import { isOpenAt } from "./is-open-at.js";

const thursdayHours = {
    hours: { 4: [{ start: "09:00", end: "17:00" }] },
} as const;

describe("isOpenAt", () => {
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
            isOpenAt({
                date: "2026-11-26T17:00:00Z",
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBe(false);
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

    it("returns false when the date is not usable", () => {
        expect(
            isOpenAt({
                date: "nope",
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isOpenAt({
                date: "2026-11-26T12:00:00Z",
                schedule: thursdayHours,
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
        expect(
            isOpenAt({
                date: "2026-11-26T12:00:00Z",
                schedule: { hours: { 4: [{ start: "25:00", end: "17:00" }] } },
                timeZone: "UTC",
            }),
        ).toBe(false);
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
        expect(
            isOpenAt({
                date: "2026-11-26T12:00:00Z",
                schedule: {
                    hours: {
                        4: [
                            {
                                start: {
                                    hour: 9,
                                    minute: 0,
                                    second: 0,
                                    millisecond: 0,
                                },
                                end: {
                                    hour: 17,
                                    minute: 0,
                                    second: 0,
                                    millisecond: 0,
                                },
                            },
                        ],
                    },
                },
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2026-11-26T12:00:00Z"));
        const time = date.getTime();

        expect(
            isOpenAt({
                date,
                schedule: thursdayHours,
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(date.getTime()).toBe(time);
    });
});

describe("isOpenAt undefined weekdays", () => {
    it("treats a weekday that is undefined as closed", () => {
        const schedule = {
            hours: {
                4: [{ start: "09:00", end: "17:00" }],
                // A caller without `exactOptionalPropertyTypes` can pass this.
                6: undefined as unknown as [],
            },
        };

        expect(
            isOpenAt({
                date: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
                schedule,
            }),
        ).toBe(true);
    });
});

describe("isOpenAt across a clock change", () => {
    it.each([
        ["2026-03-08T01:29:00-05:00", false],
        ["2026-03-08T01:59:00-05:00", true],
        // 02:30 is skipped, so the window ends at the end of the gap.
        ["2026-03-08T03:00:00-04:00", false],
        ["2026-11-01T01:30:00-04:00", true],
        ["2026-11-01T01:00:00-05:00", true],
        ["2026-11-01T02:30:00-05:00", false],
    ])("reads 01:30 to 02:30 on the wall clock at %s", (date, expected) => {
        expect(
            isOpenAt({
                date,
                schedule: { hours: { 7: [{ start: "01:30", end: "02:30" }] } },
                timeZone: "America/New_York",
            }),
        ).toBe(expected);
    });
});
