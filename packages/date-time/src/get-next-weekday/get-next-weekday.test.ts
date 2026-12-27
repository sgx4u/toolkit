import { describe, expect, it } from "vitest";
import { getNextWeekday } from "./get-next-weekday.js";

describe("getNextWeekday", () => {
    it("matches every documented example", () => {
        expect(
            getNextWeekday({
                date: "2026-11-26T15:00:00Z",
                weekday: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-30T00:00:00.000Z");
        expect(
            getNextWeekday({
                date: "2026-11-26T15:00:00Z",
                weekday: 4,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-03T00:00:00.000Z");
        expect(
            getNextWeekday({
                date: "2026-11-26T15:00:00Z",
                weekday: 4,
                timeZone: "UTC",
                includeCurrentDay: true,
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("returns the start of the day in the requested zone, including across a spring-forward Sunday", () => {
        expect(
            getNextWeekday({
                date: "2026-03-06T15:00:00Z",
                weekday: 7,
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-08T05:00:00.000Z");
    });

    it("returns undefined when the date or zone is not usable", () => {
        expect(
            getNextWeekday({ date: "nope", weekday: 1, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getNextWeekday({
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

        expect(getNextWeekday(input)?.toISOString()).toBe(
            "2026-11-30T00:00:00.000Z",
        );
        expect(date.getTime()).toBe(time);
    });

    it("goes on a week when the zone skipped the day whole", () => {
        expect(
            getNextWeekday({
                date: "2011-12-29",
                weekday: 5,
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ).toBe("2012-01-05T10:00:00.000Z");
    });
});
