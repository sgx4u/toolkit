import { describe, expect, it } from "vitest";
import { getEarliestDate } from "./get-earliest-date.js";

describe("getEarliestDate", () => {
    it("matches every example", () => {
        expect(
            getEarliestDate({
                dates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
            })?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
        expect(
            getEarliestDate({
                dates: [
                    "2024-06-01T00:00:00Z",
                    1_700_000_000_000,
                    "2024-01-01T00:00:00Z",
                ],
            })?.toISOString(),
        ).toBe("2023-11-14T22:13:20.000Z");
        expect(getEarliestDate({ dates: [] })).toBeUndefined();
    });

    it("accepts the bare form", () => {
        expect(
            getEarliestDate([
                "2024-01-02T00:00:00Z",
                "2024-01-01T00:00:00Z",
            ])?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
    });

    it("returns undefined for an unusable entry or zone", () => {
        expect(
            getEarliestDate({
                dates: ["2024-01-01T00:00:00Z", "2024-02-30"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getEarliestDate({ dates: ["2024-01-01"], timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("does not mutate the input array or dates", () => {
        const first = new Date("2024-01-02T00:00:00Z");
        const second = new Date("2024-01-01T00:00:00Z");
        const dates = Object.freeze([first, second]);
        const times = [first.getTime(), second.getTime()];

        const result = getEarliestDate(dates);
        expect(result).not.toBe(second);
        expect(dates).toEqual([first, second]);
        expect([first.getTime(), second.getTime()]).toEqual(times);
    });
});
