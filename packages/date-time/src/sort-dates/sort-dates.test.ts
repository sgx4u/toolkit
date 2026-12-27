import { describe, expect, it } from "vitest";
import { sortDates } from "./sort-dates.js";

describe("sortDates", () => {
    it("matches every example", () => {
        expect(
            sortDates({
                dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-01-01T00:00:00.000Z", "2024-01-02T00:00:00.000Z"]);
        expect(
            sortDates({
                dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
                order: "descending",
            })?.[0]?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
        expect(sortDates({ dates: [] })?.length).toBe(0);
    });

    it("accepts the bare form and keeps equal instants stable", () => {
        const first = "2024-01-01T00:00:00.000Z";
        const second = "2024-01-01T00:00:00Z";
        expect(
            sortDates([second, "2024-01-02T00:00:00Z", first])?.map((date) =>
                date.toISOString(),
            ),
        ).toEqual([
            "2024-01-01T00:00:00.000Z",
            "2024-01-01T00:00:00.000Z",
            "2024-01-02T00:00:00.000Z",
        ]);
    });

    it("returns undefined for an unusable entry or zone", () => {
        expect(
            sortDates({
                dates: ["2024-01-01T00:00:00Z", "2024-02-30"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            sortDates({
                dates: ["2024-01-01"],
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input array or dates", () => {
        const first = new Date("2024-01-02T00:00:00Z");
        const second = new Date("2024-01-01T00:00:00Z");
        const dates = Object.freeze([first, second]);
        const times = [first.getTime(), second.getTime()];

        const result = sortDates(dates);
        expect(result?.[0]).not.toBe(second);
        expect(dates).toEqual([first, second]);
        expect([first.getTime(), second.getTime()]).toEqual(times);
    });
});
