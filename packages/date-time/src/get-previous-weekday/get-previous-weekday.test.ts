import { describe, expect, it } from "vitest";
import { getPreviousWeekday } from "./get-previous-weekday.js";

describe("getPreviousWeekday", () => {
    it("matches every documented example", () => {
        expect(
            getPreviousWeekday({
                date: "2026-11-26T15:00:00Z",
                weekday: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-23T00:00:00.000Z");
        expect(
            getPreviousWeekday({
                date: "2026-11-26T15:00:00Z",
                weekday: 4,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-19T00:00:00.000Z");
        expect(
            getPreviousWeekday({
                date: "2026-11-26T15:00:00Z",
                weekday: 4,
                timeZone: "UTC",
                includeCurrentDay: true,
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("returns the same calendar day when that day is already the weekday and includeCurrentDay is true", () => {
        expect(
            getPreviousWeekday({
                date: "2026-11-23T15:00:00Z",
                weekday: 1,
                timeZone: "UTC",
                includeCurrentDay: true,
            })?.toISOString(),
        ).toBe("2026-11-23T00:00:00.000Z");
    });

    it("goes back a full week when the date is already that weekday", () => {
        expect(
            getPreviousWeekday({
                date: "2026-11-23T15:00:00Z",
                weekday: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-16T00:00:00.000Z");
    });

    it("returns the start of the day in the requested zone", () => {
        expect(
            getPreviousWeekday({
                date: "2026-11-26T00:00:00+05:30",
                weekday: 1,
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-22T18:30:00.000Z");
    });

    it("returns undefined when the date or zone is not usable", () => {
        expect(
            getPreviousWeekday({
                date: "nope",
                weekday: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getPreviousWeekday({
                date: "2026-11-26T15:00:00Z",
                weekday: 1,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2026-11-26T15:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({
            date,
            weekday: 1 as const,
            timeZone: "UTC",
        });

        expect(getPreviousWeekday(input)?.toISOString()).toBe(
            "2026-11-23T00:00:00.000Z",
        );
        expect(date.getTime()).toBe(time);
    });

    it("goes back a week when the zone skipped the day whole", () => {
        expect(
            getPreviousWeekday({
                date: "2011-12-31",
                weekday: 5,
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ).toBe("2011-12-23T10:00:00.000Z");
    });
});
