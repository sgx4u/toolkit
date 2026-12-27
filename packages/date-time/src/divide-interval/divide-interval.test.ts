import { describe, expect, it } from "vitest";
import { divideInterval } from "./divide-interval.js";

describe("divideInterval", () => {
    it("splits ten milliseconds into two equal parts", () => {
        expect(
            divideInterval({
                interval: { start: new Date(0), end: new Date(10) },
                partCount: 2,
            })?.map((part) => [part.start.getTime(), part.end.getTime()]),
        ).toEqual([
            [0, 5],
            [5, 10],
        ]);
    });

    it("gives the extra milliseconds to the earlier parts and splits a leap day in half", () => {
        expect(
            divideInterval({
                interval: { start: new Date(0), end: new Date(10) },
                partCount: 3,
            })?.map((part) => [part.start.getTime(), part.end.getTime()]),
        ).toEqual([
            [0, 4],
            [4, 7],
            [7, 10],
        ]);
        const leapDay = divideInterval({
            interval: {
                start: new Date("2024-02-29T00:00:00Z"),
                end: new Date("2024-03-01T00:00:00Z"),
            },
            partCount: 2,
        });
        expect(leapDay?.map((part) => part.end.toISOString())).toEqual([
            "2024-02-29T12:00:00.000Z",
            "2024-03-01T00:00:00.000Z",
        ]);
        const yearBoundary = divideInterval({
            interval: {
                start: new Date("2024-12-31T00:00:00Z"),
                end: new Date("2025-01-01T00:00:00Z"),
            },
            partCount: 1,
        });
        expect(yearBoundary?.[0]?.start.toISOString()).toBe(
            "2024-12-31T00:00:00.000Z",
        );
        expect(yearBoundary?.[0]?.end.toISOString()).toBe(
            "2025-01-01T00:00:00.000Z",
        );
        const empty = divideInterval({
            interval: { start: new Date(5), end: new Date(5) },
            partCount: 2,
        });
        expect(empty?.map((part) => part.start.getTime())).toEqual([5, 5]);
        expect(
            empty?.every((part) => part.start.getTime() === part.end.getTime()),
        ).toBe(true);
    });

    it("returns undefined for a part count that is not a positive integer and for an inverted interval", () => {
        expect(
            divideInterval({
                interval: { start: new Date(0), end: new Date(10) },
                partCount: 0,
            }),
        ).toBeUndefined();
        expect(
            divideInterval({
                interval: { start: new Date(0), end: new Date(10) },
                partCount: 1.5,
            }),
        ).toBeUndefined();
        expect(
            divideInterval({
                interval: { start: new Date(0), end: new Date(10) },
                partCount: Number.NaN,
            }),
        ).toBeUndefined();
        expect(
            divideInterval({
                interval: { start: new Date(10), end: new Date(0) },
                partCount: 2,
            }),
        ).toBeUndefined();
    });

    it("returns undefined for an invalid interval", () => {
        expect(
            divideInterval({
                interval: { start: new Date(Number.NaN), end: new Date(1) },
                partCount: 2,
            }),
        ).toBeUndefined();
    });

    it("returns undefined for a part count above 100000", () => {
        expect(
            divideInterval({
                interval: { start: new Date(0), end: new Date(1e9) },
                partCount: 1e9,
            }),
        ).toBeUndefined();
    });

    it("reads date strings", () => {
        expect(
            divideInterval({
                interval: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-01-01T00:00:10Z",
                },
                partCount: 2,
            })?.map((part) => part.end.toISOString()),
        ).toEqual(["2026-01-01T00:00:05.000Z", "2026-01-01T00:00:10.000Z"]);
    });

    it("does not mutate frozen inputs", () => {
        const start = new Date(0);
        const end = new Date(10);
        const interval = Object.freeze({ start, end });
        const input = Object.freeze({ interval, partCount: 2 });

        divideInterval(input);

        expect(start.getTime()).toBe(0);
        expect(end.getTime()).toBe(10);
        expect(input.partCount).toBe(2);
    });

    it("reads a date-only string as midnight in the time zone", () => {
        const interval = { start: "2024-03-10", end: "2024-03-11" };

        expect(
            divideInterval({
                interval,
                partCount: 1,
                timeZone: "America/New_York",
            })?.map((part) => part.end.getTime() - part.start.getTime()),
        ).toEqual([23 * 3_600_000]);
        expect(
            divideInterval({ interval, partCount: 1, timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });
});
