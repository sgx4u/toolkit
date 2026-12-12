import { describe, expect, it } from "vitest";
import { divideInterval, getIntervalGaps } from "../index.js";

describe("interval gaps and division", () => {
    it("finds the gap between two intervals and splits ten milliseconds in half", () => {
        const gaps = getIntervalGaps({
            intervals: [
                { start: new Date(0), end: new Date(5) },
                { start: new Date(10), end: new Date(15) },
            ],
        });
        expect(gaps?.[0]?.start.getTime()).toBe(5);
        expect(gaps?.[0]?.end.getTime()).toBe(10);
        expect(
            divideInterval({
                interval: { start: new Date(0), end: new Date(10) },
                partCount: 2,
            })?.map((part) => part.end.getTime()),
        ).toEqual([5, 10]);
        expect(() =>
            divideInterval({
                interval: { start: new Date(0), end: new Date(10) },
                partCount: 0,
            }),
        ).toThrow(RangeError);
    });

    it("throws when intervals is not an array", () => {
        expect(() => getIntervalGaps({ intervals: null as never })).toThrow(
            TypeError,
        );
    });
});

describe("getIntervalGaps unusable intervals", () => {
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
});

describe("getIntervalGaps window edges and empty intervals", () => {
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
});
