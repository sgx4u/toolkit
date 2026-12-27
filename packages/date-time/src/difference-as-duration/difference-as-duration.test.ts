import { describe, expect, it } from "vitest";
import { differenceAsDuration } from "./difference-as-duration.js";

describe("differenceAsDuration", () => {
    it("matches every example", () => {
        expect(
            differenceAsDuration({
                later: "2026-01-01T01:00:00Z",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ hours: 1 });
        expect(
            differenceAsDuration({
                later: "2025-03-01T00:00:00Z",
                earlier: "2024-02-29T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ years: 1, days: 1 });
        expect(
            differenceAsDuration({
                later: "2025-01-01T12:00:00Z",
                earlier: "2024-12-31T00:00:00Z",
                timeZone: "UTC",
                largestUnit: "day",
            }),
        ).toEqual({ days: 1, hours: 12 });
        expect(
            differenceAsDuration({
                later: "2024-03-10T08:00:00Z",
                earlier: "2024-03-10T06:00:00Z",
                timeZone: "America/New_York",
                largestUnit: "hour",
            }),
        ).toEqual({ hours: 2 });
    });

    it.each([
        ["2026-08-01", "year", { months: 6 }],
        ["2027-03-01", "year", { years: 1 }],
        ["2027-12-01", "year", { years: 1, months: 9 }],
        ["2026-03-01", "quarter", {}],
        ["2027-03-01", "quarter", { months: 12 }],
        ["2025-05-01", "year", { months: -6 }],
    ] as const)(
        "keeps whole quarters to %s with largestUnit %s",
        (later, largestUnit, expected) => {
            expect(
                differenceAsDuration({
                    later,
                    earlier: "2026-01-01",
                    timeZone: "UTC",
                    largestUnit,
                    smallestUnit: "quarter",
                }),
            ).toEqual(expected);
        },
    );

    it.each(["month", "week", "day"] as const)(
        "has no quarters under largestUnit %s",
        (largestUnit) => {
            expect(
                differenceAsDuration({
                    later: "2026-08-01",
                    earlier: "2026-01-01",
                    timeZone: "UTC",
                    largestUnit,
                    smallestUnit: "quarter",
                }),
            ).toBeUndefined();
        },
    );

    it("returns undefined when units are inverted or a value is unusable", () => {
        expect(
            differenceAsDuration({
                later: "2026-01-01T01:00:00Z",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                largestUnit: "hour",
                smallestUnit: "day",
            }),
        ).toBeUndefined();
        expect(
            differenceAsDuration({
                later: "2024-02-30",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            differenceAsDuration({
                later: "2026-01-01T01:00:00Z",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input dates", () => {
        const later = new Date("2026-01-01T01:00:00Z");
        const earlier = new Date("2026-01-01T00:00:00Z");
        const times = [later.getTime(), earlier.getTime()];

        expect(
            differenceAsDuration({ later, earlier, timeZone: "UTC" }),
        ).toEqual({ hours: 1 });
        expect([later.getTime(), earlier.getTime()]).toEqual(times);
    });
});
