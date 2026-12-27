import { describe, expect, it } from "vitest";
import { mergeIntervals } from "./merge-intervals.js";

describe("mergeIntervals", () => {
    it("merges touching intervals and does not reorder the input", () => {
        const first = { start: new Date(0), end: new Date(10) };
        const second = { start: new Date(10), end: new Date(20) };
        const merged = mergeIntervals({ intervals: [second, first] });
        expect(merged)?.toHaveLength(1);
        expect(merged?.[0]?.start.getTime()).toBe(0);
        expect(merged?.[0]?.end.getTime()).toBe(20);
        const original = [second, first];
        mergeIntervals({ intervals: original });
        expect(original[0]).toBe(second);
    });

    it("accepts the bare list", () => {
        expect(
            mergeIntervals([
                { start: new Date(0), end: new Date(10) },
                { start: new Date(10), end: new Date(20) },
            ]),
        )?.toHaveLength(1);
    });

    it("matches the documented examples", () => {
        expect(
            mergeIntervals({
                intervals: [
                    { start: new Date(0), end: new Date(10) },
                    { start: new Date(10), end: new Date(20) },
                ],
            })?.length,
        ).toBe(1);
        expect(
            mergeIntervals({
                intervals: [
                    { start: new Date(0), end: new Date(10) },
                    { start: new Date(10), end: new Date(20) },
                ],
                mergeTouching: false,
            })?.length,
        ).toBe(2);
        expect(
            mergeIntervals({
                intervals: [
                    { start: new Date(10), end: new Date(20) },
                    { start: new Date(0), end: new Date(15) },
                ],
            })?.[0]?.end.getTime(),
        ).toBe(20);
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

    it("reads date-only strings as midnight in timeZone", () => {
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
        expect(
            mergeIntervals({ intervals: [], timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("does not mutate frozen inputs or reuse their dates", () => {
        const start = new Date(0);
        const end = new Date(10);
        const intervals = Object.freeze([Object.freeze({ start, end })]);
        const merged = mergeIntervals(intervals);

        expect(merged?.[0]?.start).not.toBe(start);
        expect(start.getTime()).toBe(0);
        expect(end.getTime()).toBe(10);
        expect(intervals).toHaveLength(1);
    });
});
