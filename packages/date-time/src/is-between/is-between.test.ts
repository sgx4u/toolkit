import { describe, expect, it } from "vitest";
import { isBetween } from "./is-between.js";

describe("isBetween", () => {
    it("matches every example", () => {
        expect(
            isBetween({
                date: "2024-01-02T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-03T00:00:00Z",
            }),
        ).toBe(true);
        expect(
            isBetween({
                date: "2024-01-01T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-03T00:00:00Z",
                includeStart: false,
            }),
        ).toBe(false);
        expect(
            isBetween({
                date: "2024-01-02T00:00:00Z",
                start: "2024-01-03T00:00:00Z",
                end: "2024-01-01T00:00:00Z",
            }),
        ).toBe(false);
    });

    it("honours includeEnd and date-only strings in a zone", () => {
        expect(
            isBetween({
                date: "2024-01-03T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-03T00:00:00Z",
                includeEnd: false,
            }),
        ).toBe(false);
        expect(
            isBetween({
                date: "2024-01-02",
                start: "2024-01-01",
                end: "2024-01-03",
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("returns false for unusable values", () => {
        expect(
            isBetween({
                date: "2024-02-30",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-03T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isBetween({
                date: "2024-01-02T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-03T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
    });

    it("does not mutate the input dates", () => {
        const date = new Date("2024-01-02T00:00:00Z");
        const start = new Date("2024-01-01T00:00:00Z");
        const end = new Date("2024-01-03T00:00:00Z");
        const times = [date.getTime(), start.getTime(), end.getTime()];

        expect(isBetween({ date, start, end })).toBe(true);
        expect([date.getTime(), start.getTime(), end.getTime()]).toEqual(times);
    });
});
