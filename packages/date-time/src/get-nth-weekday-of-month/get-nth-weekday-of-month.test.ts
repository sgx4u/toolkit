import { describe, expect, it } from "vitest";
import { getNthWeekdayOfMonth } from "./get-nth-weekday-of-month.js";

describe("getNthWeekdayOfMonth", () => {
    it("matches every documented example", () => {
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 11,
                weekday: 4,
                occurrence: 4,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 2,
                weekday: 1,
                occurrence: -1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-02-23T00:00:00.000Z");
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 2,
                weekday: 1,
                occurrence: 5,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns the last Thursday of November 2026 and undefined when the fifth Monday is missing", () => {
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 11,
                weekday: 4,
                occurrence: -1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 11,
                weekday: 1,
                occurrence: 6,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 11,
                weekday: 4,
                occurrence: Number.NaN,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 11,
                weekday: 4,
                occurrence: 0,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 13,
                weekday: 4,
                occurrence: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 11,
                weekday: 4,
                occurrence: 1,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it.each([
        Number.POSITIVE_INFINITY,
        Number.NaN,
        1.5,
        275_761,
        -271_822,
        1e15,
    ])("returns undefined for the year %s", (year) => {
        expect(
            getNthWeekdayOfMonth({
                year,
                month: 11,
                weekday: 4,
                occurrence: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("places the result at local midnight", () => {
        expect(
            getNthWeekdayOfMonth({
                year: 2026,
                month: 11,
                weekday: 4,
                occurrence: 4,
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-25T18:30:00.000Z");
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            year: 2026,
            month: 11,
            weekday: 4 as const,
            occurrence: 4,
            timeZone: "UTC",
        });

        expect(getNthWeekdayOfMonth(input)?.toISOString()).toBe(
            "2026-11-26T00:00:00.000Z",
        );
        expect(input.year).toBe(2026);
    });

    it("gives undefined for a day the zone skipped whole", () => {
        expect(
            getNthWeekdayOfMonth({
                year: 2011,
                month: 12,
                weekday: 5,
                occurrence: 5,
                timeZone: "Pacific/Apia",
            }),
        ).toBeUndefined();
        expect(
            getNthWeekdayOfMonth({
                year: 2011,
                month: 12,
                weekday: 5,
                occurrence: 4,
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ).toBe("2011-12-23T10:00:00.000Z");
    });
});
