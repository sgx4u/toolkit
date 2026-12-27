import { describe, expect, it } from "vitest";
import { doesIntervalContain } from "./does-interval-contain.js";

describe("doesIntervalContain", () => {
    it("matches every documented example", () => {
        expect(
            doesIntervalContain({
                outer: { start: new Date(0), end: new Date(10) },
                inner: { start: new Date(2), end: new Date(8) },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer: { start: new Date(0), end: new Date(10) },
                inner: { start: new Date(0), end: new Date(10) },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer: { start: new Date(0), end: new Date(10) },
                inner: { start: new Date(10), end: new Date(10) },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer: { start: new Date(0), end: new Date(10) },
                inner: { start: new Date(8), end: new Date(12) },
            }),
        ).toBe(false);
    });

    it("contains a nested interval and itself, and rejects one that sticks out", () => {
        const outer = {
            start: new Date("2026-01-01T00:00:00Z"),
            end: new Date("2026-01-03T00:00:00Z"),
        };
        expect(doesIntervalContain({ outer, inner: outer })).toBe(true);
        expect(
            doesIntervalContain({
                outer,
                inner: {
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2026-01-03T00:00:00Z"),
                },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer,
                inner: {
                    start: new Date("2025-12-31T00:00:00Z"),
                    end: new Date("2026-01-02T00:00:00Z"),
                },
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer,
                inner: {
                    start: new Date("2026-01-02T00:00:00Z"),
                    end: new Date("2026-01-04T00:00:00Z"),
                },
            }),
        ).toBe(false);
    });

    it("contains an empty inner interval from outer.start through outer.end inclusive", () => {
        const outer = { start: new Date(0), end: new Date(10) };
        expect(
            doesIntervalContain({
                outer,
                inner: { start: new Date(0), end: new Date(0) },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer,
                inner: { start: new Date(5), end: new Date(5) },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer,
                inner: { start: new Date(10), end: new Date(10) },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer,
                inner: { start: new Date(-1), end: new Date(-1) },
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer,
                inner: { start: new Date(11), end: new Date(11) },
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer: { start: new Date(5), end: new Date(5) },
                inner: { start: new Date(5), end: new Date(5) },
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer: { start: new Date(5), end: new Date(5) },
                inner: { start: new Date(5), end: new Date(6) },
            }),
        ).toBe(false);
    });

    it("reads date-only sides as midnight in timeZone", () => {
        const outer = { start: "2026-01-01", end: "2026-01-03" };
        const inner = { start: "2026-01-01", end: "2026-01-02" };
        expect(
            doesIntervalContain({
                outer,
                inner,
                timeZone: "Asia/Tokyo",
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer,
                inner,
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            doesIntervalContain({
                outer: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-01-02T00:00:00Z",
                },
                inner: {
                    start: "2025-12-31T16:00:00Z",
                    end: "2026-01-01T16:00:00Z",
                },
                timeZone: "Asia/Tokyo",
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer,
                inner,
            }),
        ).toBe(true);
    });

    it("returns false when an interval or the zone is unusable", () => {
        const usable = { start: new Date(0), end: new Date(10) };
        expect(
            doesIntervalContain({
                outer: { start: new Date(5), end: new Date(1) },
                inner: usable,
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer: usable,
                inner: { start: new Date(5), end: new Date(1) },
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer: { start: "2024-02-30", end: new Date(10) },
                inner: usable,
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer: usable,
                inner: { start: new Date(Number.NaN), end: new Date(1) },
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer: usable,
                inner: usable,
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
        expect(
            doesIntervalContain({
                outer: { start: "2011-12-30", end: "2011-12-31" },
                inner: usable,
                timeZone: "Pacific/Apia",
            }),
        ).toBe(false);
    });

    it("does not mutate frozen inputs", () => {
        const outerStart = new Date(0);
        const outerEnd = new Date(10);
        const innerStart = new Date(2);
        const innerEnd = new Date(8);
        const input = Object.freeze({
            outer: Object.freeze({ start: outerStart, end: outerEnd }),
            inner: Object.freeze({ start: innerStart, end: innerEnd }),
        });

        expect(doesIntervalContain(input)).toBe(true);
        expect(outerStart.getTime()).toBe(0);
        expect(outerEnd.getTime()).toBe(10);
        expect(innerStart.getTime()).toBe(2);
        expect(innerEnd.getTime()).toBe(8);
    });
});
