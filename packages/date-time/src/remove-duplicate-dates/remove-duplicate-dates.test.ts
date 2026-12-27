import { describe, expect, it } from "vitest";
import { removeDuplicateDates } from "./remove-duplicate-dates.js";

describe("removeDuplicateDates", () => {
    it("matches every example", () => {
        expect(
            removeDuplicateDates({
                dates: [
                    "2024-06-15T01:00:00Z",
                    "2024-06-15T20:00:00Z",
                    "2024-06-16T00:00:00Z",
                ],
                unit: "day",
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-06-15T01:00:00.000Z", "2024-06-16T00:00:00.000Z"]);
        expect(
            removeDuplicateDates({
                dates: ["2024-01-01T00:00:00Z", "2024-01-01T00:00:00Z"],
            })?.length,
        ).toBe(1);
        expect(
            removeDuplicateDates({
                dates: ["2024-03-10T06:30:00Z", "2024-03-10T07:30:00Z"],
                unit: "day",
                timeZone: "America/New_York",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-03-10T06:30:00.000Z"]);
    });

    it("accepts the bare form", () => {
        expect(
            removeDuplicateDates([
                "2024-01-01T00:00:00Z",
                "2024-01-01T00:00:00Z",
            ])?.length,
        ).toBe(1);
    });

    it("returns undefined for an unusable entry or zone", () => {
        expect(
            removeDuplicateDates({
                dates: ["2024-01-01T00:00:00Z", "2024-02-30"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            removeDuplicateDates({
                dates: ["2024-01-01"],
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input array or dates", () => {
        const first = new Date("2024-01-01T00:00:00Z");
        const second = new Date("2024-01-01T00:00:00Z");
        const dates = Object.freeze([first, second]);
        const times = [first.getTime(), second.getTime()];

        const result = removeDuplicateDates(dates);
        expect(result?.[0]).not.toBe(first);
        expect(dates).toEqual([first, second]);
        expect([first.getTime(), second.getTime()]).toEqual(times);
    });
});
