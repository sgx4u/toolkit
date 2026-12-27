import { describe, expect, it } from "vitest";
import { getIntervalGaps } from "./get-interval-gaps.js";

describe("getIntervalGaps", () => {
    it("finds the gap between two intervals", () => {
        const gaps = getIntervalGaps({
            intervals: [
                { start: new Date(0), end: new Date(5) },
                { start: new Date(10), end: new Date(15) },
            ],
        });
        expect(gaps?.[0]?.start.getTime()).toBe(5);
        expect(gaps?.[0]?.end.getTime()).toBe(10);
    });

    it("accepts the bare list", () => {
        expect(
            getIntervalGaps([
                { start: new Date(0), end: new Date(5) },
                { start: new Date(10), end: new Date(15) },
            ])?.map((gap) => [gap.start.getTime(), gap.end.getTime()]),
        ).toEqual([[5, 10]]);
    });

    it("matches the documented examples", () => {
        expect(
            getIntervalGaps({
                intervals: [
                    { start: new Date(0), end: new Date(5) },
                    { start: new Date(10), end: new Date(15) },
                ],
            })?.map((gap) => [gap.start.getTime(), gap.end.getTime()]),
        ).toEqual([[5, 10]]);
        expect(
            getIntervalGaps({
                intervals: [{ start: new Date(5), end: new Date(10) }],
                within: {
                    start: new Date(0),
                    end: new Date(20),
                },
            })?.map((gap) => [gap.start.getTime(), gap.end.getTime()]),
        ).toEqual([
            [0, 5],
            [10, 20],
        ]);
        expect(
            getIntervalGaps({
                intervals: [
                    { start: new Date(0), end: new Date(10) },
                    { start: new Date(10), end: new Date(20) },
                ],
            })?.length,
        ).toBe(0);
    });

    it("returns undefined when an interval is malformed", () => {
        expect(
            getIntervalGaps({ intervals: [{ start: "x", end: "y" } as never] }),
        ).toBeUndefined();
    });

    it("returns undefined when within is malformed", () => {
        expect(
            getIntervalGaps({
                intervals: [{ start: new Date(0), end: new Date(5) }],
                within: { start: "x", end: "y" } as never,
            }),
        ).toBeUndefined();
    });

    it("returns every gap between three separated intervals", () => {
        const gaps = getIntervalGaps({
            intervals: [
                { start: new Date(0), end: new Date(5) },
                { start: new Date(10), end: new Date(15) },
                { start: new Date(20), end: new Date(25) },
            ],
        });
        expect(
            gaps?.map((gap) => [gap.start.getTime(), gap.end.getTime()]),
        ).toEqual([
            [5, 10],
            [15, 20],
        ]);
    });

    it("stays inside the window when a covered interval starts after it", () => {
        const gaps = getIntervalGaps({
            intervals: [{ start: new Date(15), end: new Date(20) }],
            within: { start: new Date(0), end: new Date(10) },
        });

        expect(
            gaps?.map((gap) => [gap.start.getTime(), gap.end.getTime()]),
        ).toEqual([[0, 10]]);
    });

    it("treats an empty interval as covering nothing", () => {
        expect(
            getIntervalGaps({
                intervals: [{ start: new Date(5), end: new Date(5) }],
                within: { start: new Date(0), end: new Date(10) },
            })?.map((gap) => [gap.start.getTime(), gap.end.getTime()]),
        ).toEqual([[0, 10]]);
        expect(
            getIntervalGaps({
                intervals: [
                    { start: new Date(0), end: new Date(5) },
                    { start: new Date(7), end: new Date(7) },
                    { start: new Date(10), end: new Date(15) },
                ],
            })?.map((gap) => [gap.start.getTime(), gap.end.getTime()]),
        ).toEqual([[5, 10]]);
    });

    it("does not mutate frozen inputs or reuse their dates", () => {
        const start = new Date(0);
        const end = new Date(5);
        const laterStart = new Date(10);
        const laterEnd = new Date(15);
        const intervals = Object.freeze([
            Object.freeze({ start, end }),
            Object.freeze({ start: laterStart, end: laterEnd }),
        ]);
        const gaps = getIntervalGaps(intervals);

        expect(gaps?.[0]?.start).not.toBe(end);
        expect(start.getTime()).toBe(0);
        expect(laterEnd.getTime()).toBe(15);
        expect(intervals).toHaveLength(2);
    });

    it("reads strings and numbers, with a date-only string at midnight in the time zone", () => {
        expect(
            getIntervalGaps({
                intervals: [{ start: "2024-03-10", end: "2024-03-11" }],
                within: {
                    start: Date.parse("2024-03-10T00:00:00Z"),
                    end: "2024-03-11T05:00:00Z",
                },
                timeZone: "America/New_York",
            })?.map((gap) => [gap.start.toISOString(), gap.end.toISOString()]),
        ).toEqual([
            ["2024-03-10T00:00:00.000Z", "2024-03-10T05:00:00.000Z"],
            ["2024-03-11T04:00:00.000Z", "2024-03-11T05:00:00.000Z"],
        ]);
    });

    it("returns undefined for a time zone the runtime cannot use", () => {
        expect(
            getIntervalGaps({
                intervals: [{ start: new Date(0), end: new Date(5) }],
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });
});
