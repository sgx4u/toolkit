import { describe, expect, it } from "vitest";
import {
    createInterval,
    doIntervalsOverlap,
    getIntervalIntersection,
    isValidInterval,
    isWithinInterval,
    mergeIntervals,
    subtractIntervals,
} from "../index.js";
import type { IntervalType } from "../types/interval.type.js";

function interval(start: number, end: number): IntervalType {
    const value = createInterval({ start, end });
    if (value === undefined) {
        throw new Error("expected an interval");
    }
    return value;
}

describe("intervals", () => {
    it("merges touching intervals and subtracts a cut", () => {
        const first = interval(0, 10);
        const second = interval(10, 20);
        const merged = mergeIntervals({ intervals: [second, first] });
        expect(merged)?.toHaveLength(1);
        expect(merged?.[0]?.start.getTime()).toBe(0);
        expect(merged?.[0]?.end.getTime()).toBe(20);
        expect(doIntervalsOverlap({ first, second })).toBe(false);
        expect(
            doIntervalsOverlap({
                first,
                second,
                countTouchingAsOverlap: true,
            }),
        ).toBe(true);
        expect(isWithinInterval({ date: 0, interval: first })).toBe(true);
        expect(isWithinInterval({ date: 10, interval: first })).toBe(false);
        expect(
            getIntervalIntersection({
                first,
                second: interval(5, 15),
            })?.start.getTime(),
        ).toBe(5);
        expect(
            subtractIntervals({
                start: first.start,
                end: first.end,
                removed: [interval(2, 4)],
            }),
        )?.toHaveLength(2);
        expect(isValidInterval({ start: new Date(0), end: new Date(0) })).toBe(
            true,
        );
        expect(createInterval({ start: 10, end: 0 })).toBeUndefined();
        const original = [second, first];
        mergeIntervals({ intervals: original });
        expect(original[0]).toBe(second);
    });
});

describe("mergeIntervals bad input", () => {
    it("throws when intervals is not an array", () => {
        expect(() => mergeIntervals({ intervals: "nope" as never })).toThrow(
            'mergeIntervals: expected "intervals" to be an array of intervals, but received "nope".',
        );
    });

    it("returns undefined when an interval is not usable", () => {
        expect(
            mergeIntervals({
                intervals: [
                    { start: new Date(0), end: new Date(5) },
                    { start: new Date(9), end: new Date(1) },
                ],
            }),
        ).toBeUndefined();
        expect(mergeIntervals({ intervals: [null as never] })).toBeUndefined();
    });
});

describe("mergeIntervals empty intervals", () => {
    it("drops an empty interval, inside another or alone", () => {
        expect(
            mergeIntervals({
                intervals: [
                    { start: new Date(5), end: new Date(5) },
                    { start: new Date(20), end: new Date(20) },
                    { start: new Date(0), end: new Date(10) },
                ],
            })?.map((interval) => [
                interval.start.getTime(),
                interval.end.getTime(),
            ]),
        ).toEqual([[0, 10]]);
    });
});

describe("mergeIntervals touching intervals", () => {
    it("keeps touching intervals apart when mergeTouching is false", () => {
        const merged = mergeIntervals({
            intervals: [
                { start: new Date(0), end: new Date(5) },
                { start: new Date(5), end: new Date(10) },
            ],
            mergeTouching: false,
        });
        expect(merged).toHaveLength(2);
    });
});

describe("mergeIntervals date-only strings", () => {
    it("reads them as midnight in timeZone", () => {
        expect(
            mergeIntervals({
                intervals: [
                    { start: "2026-01-01", end: "2026-01-02" },
                    { start: "2026-01-02", end: "2026-01-03" },
                ],
                timeZone: "Asia/Tokyo",
            })?.map((interval) => [
                interval.start.toISOString(),
                interval.end.toISOString(),
            ]),
        ).toEqual([["2025-12-31T15:00:00.000Z", "2026-01-02T15:00:00.000Z"]]);
        expect(() =>
            mergeIntervals({ intervals: [], timeZone: "Mars/Base" }),
        ).toThrow(RangeError);
    });
});
