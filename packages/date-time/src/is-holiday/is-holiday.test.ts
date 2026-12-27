import { describe, expect, it } from "vitest";
import type {
    HolidayCheckType,
    IsHolidayArgumentsType,
} from "./is-holiday.type.js";
import { isHoliday } from "./is-holiday.js";

const republicDay = { date: "2026-01-26", name: "Republic Day" };

describe("isHoliday", () => {
    it("matches a named holiday and a holiday with no name", () => {
        expect(
            isHoliday({
                date: "2026-01-26T00:00:00+05:30",
                holidays: [republicDay],
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(true);
        expect(
            isHoliday({
                date: "2026-01-26",
                holidays: [republicDay],
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(true);
        expect(
            isHoliday({
                date: "2026-01-27",
                holidays: [republicDay],
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(false);
        expect(
            isHoliday({
                date: "2026-12-25T00:00:00Z",
                holidays: ["2026-12-25T00:00:00Z"],
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("returns the name only when includeName is true", () => {
        expect(
            isHoliday({
                date: "2026-01-26",
                holidays: [republicDay, { date: "2026-01-26", name: "Later" }],
                timeZone: "Asia/Kolkata",
                includeName: true,
            }),
        ).toEqual({ isHoliday: true, name: "Republic Day" });
        expect(
            isHoliday({
                date: "2026-12-25",
                holidays: [{ date: "2026-12-25" }],
                timeZone: "UTC",
                includeName: true,
            }),
        ).toEqual({ isHoliday: true });
        expect(
            isHoliday({
                date: "2026-01-27",
                holidays: [republicDay],
                timeZone: "UTC",
                includeName: true,
            }),
        ).toEqual({ isHoliday: false });
    });

    it("returns false for a date that is not real", () => {
        expect(
            isHoliday({
                date: "not-a-date",
                holidays: [republicDay],
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isHoliday({
                date: "not-a-date",
                holidays: [republicDay],
                includeName: true,
            }),
        ).toEqual({ isHoliday: false });
    });

    it("returns no match when the holidays or the zone cannot be read", () => {
        for (const unusable of [
            { holidays: ["2024-02-30"], timeZone: "UTC" },
            { holidays: ["2026-01-26"], timeZone: "Not/AZone" },
        ]) {
            const call = { date: "2026-01-26T00:00:00Z", ...unusable };

            expect(isHoliday(call)).toBe(false);
            expect(isHoliday({ ...call, includeName: true })).toEqual({
                isHoliday: false,
            });
        }
    });

    it("returns false when no holidays are given", () => {
        expect(
            isHoliday({ date: "2026-12-25T00:00:00Z", timeZone: "UTC" }),
        ).toBe(false);
        expect(isHoliday("2026-12-25T00:00:00Z")).toBe(false);
    });

    it("does not mark the next day when the zone skipped the holiday", () => {
        expect(
            isHoliday({
                date: "2011-12-31",
                holidays: ["2011-12-30"],
                timeZone: "Pacific/Apia",
            }),
        ).toBe(false);
        expect(
            isHoliday({
                date: "2011-12-29",
                holidays: ["2011-12-29"],
                timeZone: "Pacific/Apia",
            }),
        ).toBe(true);
    });

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2026-01-26T00:00:00+05:30"));
        const time = date.getTime();

        expect(
            isHoliday({
                date,
                holidays: [republicDay],
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(true);
        expect(date.getTime()).toBe(time);
    });

    it("types the result by the form of the call", () => {
        const bare: boolean = isHoliday("2024-12-25");
        const passed: IsHolidayArgumentsType = {
            date: "2026-01-26",
            holidays: [republicDay],
            timeZone: "Asia/Kolkata",
            includeName: true,
        };
        const either: boolean | HolidayCheckType = isHoliday(passed);

        expect(bare).toBe(false);
        expect(either).toEqual({ isHoliday: true, name: "Republic Day" });
    });
});
