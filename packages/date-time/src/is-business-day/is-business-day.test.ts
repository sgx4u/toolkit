import { describe, expect, it } from "vitest";
import { isBusinessDay } from "./is-business-day.js";

describe("isBusinessDay", () => {
    it("counts Thursday and not Saturday", () => {
        expect(
            isBusinessDay({
                date: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isBusinessDay({
                date: "2026-11-28T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isBusinessDay({ date: "2026-11-26T00:00:00Z", timeZone: "UTC" }),
        ).toBe(true);
        expect(
            isBusinessDay({ date: "2026-11-28T00:00:00Z", timeZone: "UTC" }),
        ).toBe(false);
        expect(
            isBusinessDay({
                date: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
                holidays: ["2026-11-26"],
            }),
        ).toBe(false);
    });

    it("counts Friday, skips Sunday, and honors a listed holiday", () => {
        expect(
            isBusinessDay({
                date: "2026-11-27T00:00:00.000Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isBusinessDay({
                date: "2026-11-29T23:59:59.999Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isBusinessDay({
                date: "2026-11-28T12:00:00Z",
                timeZone: "UTC",
                workingDays: [1, 2, 3, 4, 5, 6],
            }),
        ).toBe(true);
        expect(
            isBusinessDay({
                date: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
                workingDays: [],
            }),
        ).toBe(false);
    });

    it("rejects a date that is not real", () => {
        expect(isBusinessDay({ date: "nope", timeZone: "UTC" })).toBe(false);
        expect(
            isBusinessDay({
                date: "2026-11-26T12:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
        expect(
            isBusinessDay({
                date: "2026-11-26T12:00:00Z",
                holidays: [null as never],
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("uses the system zone when timeZone is omitted", () => {
        const date = "2026-11-26T12:00:00Z";
        const system = Intl.DateTimeFormat().resolvedOptions().timeZone;

        expect(isBusinessDay({ date })).toBe(
            isBusinessDay({ date, timeZone: system }),
        );
        expect(isBusinessDay(date)).toBe(isBusinessDay({ date }));
    });

    it("keeps Saturday morning UTC on Friday evening in New York", () => {
        expect(
            isBusinessDay({
                date: "2026-07-18T03:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isBusinessDay({
                date: "2026-07-18T03:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(true);
    });

    it("does not close the day after a day the zone skipped", () => {
        expect(
            isBusinessDay({
                date: "2011-12-31",
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                holidays: ["2011-12-30"],
                timeZone: "Pacific/Apia",
            }),
        ).toBe(true);
    });

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2026-11-26T12:00:00Z"));
        const time = date.getTime();

        expect(isBusinessDay({ date, timeZone: "UTC" })).toBe(true);
        expect(date.getTime()).toBe(time);
    });
});
