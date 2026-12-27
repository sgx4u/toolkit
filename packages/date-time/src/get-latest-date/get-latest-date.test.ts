import { describe, expect, it } from "vitest";
import { getLatestDate } from "./get-latest-date.js";

describe("getLatestDate", () => {
    it("matches every example", () => {
        expect(
            getLatestDate({
                dates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
            })?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
        expect(
            getLatestDate({
                dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
            })?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
        expect(getLatestDate({ dates: [] })).toBeUndefined();
    });

    it("accepts the bare form", () => {
        expect(
            getLatestDate([
                "2024-01-01T00:00:00Z",
                "2024-01-02T00:00:00Z",
            ])?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
    });

    it("returns undefined for an unusable entry or zone", () => {
        expect(
            getLatestDate({
                dates: ["2024-01-01T00:00:00Z", "2024-02-30"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getLatestDate({ dates: ["2024-01-01"], timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("does not mutate the input array or dates", () => {
        const first = new Date("2024-01-01T00:00:00Z");
        const second = new Date("2024-01-02T00:00:00Z");
        const dates = Object.freeze([first, second]);
        const times = [first.getTime(), second.getTime()];

        const result = getLatestDate(dates);
        expect(result).not.toBe(second);
        expect(dates).toEqual([first, second]);
        expect([first.getTime(), second.getTime()]).toEqual(times);
    });
});
