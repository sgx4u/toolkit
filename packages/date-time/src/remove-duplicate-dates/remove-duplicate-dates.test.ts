import { describe, expect, it } from "vitest";
import { removeDuplicateDates } from "../index.js";

describe("removeDuplicateDates", () => {
    it("keeps the first date of each day in order", () => {
        const dates = [
            "2024-06-15T01:00:00Z",
            "2024-06-15T20:00:00Z",
            "2024-06-16T00:00:00Z",
        ];
        const unique = removeDuplicateDates({
            dates,
            unit: "day",
            timeZone: "UTC",
        });
        expect(unique?.map((date) => date.toISOString())).toEqual([
            "2024-06-15T01:00:00.000Z",
            "2024-06-16T00:00:00.000Z",
        ]);
        expect(dates)?.toHaveLength(3);
    });
});

describe("removeDuplicateDates unusable input", () => {
    it("throws a TypeError when dates is not an array", () => {
        expect(() => removeDuplicateDates({ dates: "nope" as never })).toThrow(
            TypeError,
        );
    });

    it("returns undefined when an entry is not a date", () => {
        expect(
            removeDuplicateDates({ dates: ["2026-01-01T00:00:00Z", "nope"] }),
        ).toBeUndefined();
    });
});

describe("removeDuplicateDates week start", () => {
    it("splits weeks on the given weekday", () => {
        const dates = ["2026-12-05T00:00:00Z", "2026-12-06T00:00:00Z"];
        const count = (weekStartsOn: 1 | 7) =>
            removeDuplicateDates({
                dates,
                unit: "week",
                weekStartsOn,
                timeZone: "UTC",
            })?.length;
        expect(count(1)).toBe(1);
        expect(count(7)).toBe(2);
    });
});
