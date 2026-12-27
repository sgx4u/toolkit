import { describe, expect, it } from "vitest";
import { clampDate } from "./clamp-date.js";

describe("clampDate", () => {
    it("matches every example", () => {
        expect(
            clampDate({
                date: "2024-01-10T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
            })?.toISOString(),
        ).toBe("2024-01-05T00:00:00.000Z");
        expect(
            clampDate({
                date: "2024-01-03T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
            })?.toISOString(),
        ).toBe("2024-01-03T00:00:00.000Z");
        expect(
            clampDate({
                date: "2023-12-31T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
            })?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
    });

    it("keeps the inclusive ends and reads date-only strings in the zone", () => {
        expect(
            clampDate({
                date: "2024-01-01T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
            })?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
        expect(
            clampDate({
                date: "2024-01-02",
                start: "2024-01-01",
                end: "2024-01-03",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2024-01-02T00:00:00.000Z");
    });

    it("returns undefined when the range is reversed or a value is unusable", () => {
        expect(
            clampDate({
                date: "2024-01-03T00:00:00Z",
                start: "2024-01-05T00:00:00Z",
                end: "2024-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            clampDate({
                date: "2024-02-30",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            clampDate({
                date: "2024-01-03T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input dates", () => {
        const date = new Date("2024-01-10T00:00:00Z");
        const start = new Date("2024-01-01T00:00:00Z");
        const end = new Date("2024-01-05T00:00:00Z");
        const times = [date.getTime(), start.getTime(), end.getTime()];

        const result = clampDate({ date, start, end });
        expect(result).not.toBe(date);
        expect(result).not.toBe(end);
        expect([date.getTime(), start.getTime(), end.getTime()]).toEqual(times);
    });
});
