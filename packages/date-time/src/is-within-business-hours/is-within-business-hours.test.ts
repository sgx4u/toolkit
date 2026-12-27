import { describe, expect, it } from "vitest";
import { isWithinBusinessHours } from "./is-within-business-hours.js";

const utc = { timeZone: "UTC" };
const lunchBreakHours = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "17:00" },
];

describe("isWithinBusinessHours", () => {
    it("includes 09:00 and excludes 17:00 on a business day", () => {
        expect(
            isWithinBusinessHours({ date: "2026-11-26T09:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T12:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T16:59:59Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T17:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T08:59:59Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-28T12:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-29T12:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2024-02-29T12:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2024-02-29T17:00:00Z", ...utc }),
        ).toBe(false);
    });

    it("closes a holiday and can treat the whole business day as open", () => {
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
                holidays: ["2026-11-26"],
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T03:00:00Z",
                timeZone: "UTC",
                businessHours: [],
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-28T12:00:00Z",
                timeZone: "UTC",
                businessHours: [],
            }),
        ).toBe(false);
    });

    it("honors a split day and an overnight window", () => {
        const split = { ...utc, businessHours: lunchBreakHours };
        const overnight = {
            ...utc,
            businessHours: [{ start: "22:00", end: "06:00" }],
        };

        expect(
            isWithinBusinessHours({ date: "2026-11-26T09:00:00Z", ...split }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T12:00:00Z", ...split }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T13:00:00Z", ...split }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-27T23:00:00Z",
                ...overnight,
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-28T02:00:00Z",
                ...overnight,
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-30T22:00:00Z",
                ...overnight,
            }),
        ).toBe(true);
    });

    it("uses the local clock across a daylight-saving change", () => {
        const newYork = { timeZone: "America/New_York" };

        expect(
            isWithinBusinessHours({ date: "2024-03-11T13:00:00Z", ...newYork }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2024-03-11T12:00:00Z", ...newYork }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T14:00:00Z", ...newYork }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T13:59:00Z", ...newYork }),
        ).toBe(false);
    });

    it("returns false when the date, zone, or calendar is not usable", () => {
        expect(isWithinBusinessHours({ date: "2024-02-30", ...utc })).toBe(
            false,
        );
        expect(
            isWithinBusinessHours({ date: new Date(Number.NaN), ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T12:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T10:00:00Z",
                businessHours: [{ start: "nope", end: "17:00" }],
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T12:00:00Z",
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("accepts clock objects as range bounds", () => {
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T10:00:00Z",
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

    it("is closed during a lunch break and open on either side of it", () => {
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T11:59:59Z",
                businessHours: lunchBreakHours,
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T12:30:00Z",
                businessHours: lunchBreakHours,
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T13:00:00Z",
                businessHours: lunchBreakHours,
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("is open on a custom working day", () => {
        expect(
            isWithinBusinessHours({
                date: "2026-11-29T12:00:00Z",
                workingDays: [7],
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("accepts the bare date form", () => {
        expect(typeof isWithinBusinessHours("2026-11-26T12:00:00Z")).toBe(
            "boolean",
        );
    });

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2026-11-26T12:00:00Z"));
        const time = date.getTime();

        expect(isWithinBusinessHours({ date, ...utc })).toBe(true);
        expect(date.getTime()).toBe(time);
    });
});
