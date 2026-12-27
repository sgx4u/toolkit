import { describe, expect, it } from "vitest";
import { doIntervalsOverlap } from "./do-intervals-overlap.js";

describe("doIntervalsOverlap", () => {
    it("treats a shared endpoint as disjoint unless touching counts", () => {
        const first = {
            start: new Date("2026-01-01T00:00:00Z"),
            end: new Date("2026-01-02T00:00:00Z"),
        };
        const second = {
            start: new Date("2026-01-02T00:00:00Z"),
            end: new Date("2026-01-03T00:00:00Z"),
        };
        expect(doIntervalsOverlap({ first: first, second: second })).toBe(
            false,
        );
        expect(
            doIntervalsOverlap({
                first: first,
                second: second,
                countTouchingAsOverlap: false,
            }),
        ).toBe(false);
        expect(
            doIntervalsOverlap({
                first: first,
                second: second,
                countTouchingAsOverlap: true,
            }),
        ).toBe(true);
        expect(doIntervalsOverlap({ first: first, second: first })).toBe(true);
    });

    it("matches the documented examples", () => {
        expect(
            doIntervalsOverlap({
                first: { start: new Date(0), end: new Date(10) },
                second: { start: new Date(10), end: new Date(20) },
            }),
        ).toBe(false);
        expect(
            doIntervalsOverlap({
                first: { start: new Date(0), end: new Date(10) },
                second: { start: new Date(10), end: new Date(20) },
                countTouchingAsOverlap: true,
            }),
        ).toBe(true);
    });

    it("overlaps a leap day with March and keeps a year boundary that only touches disjoint", () => {
        const leapDay = {
            start: new Date("2024-02-29T00:00:00Z"),
            end: new Date("2024-03-01T00:00:00Z"),
        };
        const march = {
            start: new Date("2024-02-29T12:00:00Z"),
            end: new Date("2024-03-02T00:00:00Z"),
        };
        expect(doIntervalsOverlap({ first: leapDay, second: march })).toBe(
            true,
        );
        const lastDay = {
            start: new Date("2024-12-31T00:00:00Z"),
            end: new Date("2025-01-01T00:00:00Z"),
        };
        const newYear = {
            start: new Date("2025-01-01T00:00:00Z"),
            end: new Date("2025-01-02T00:00:00Z"),
        };
        expect(doIntervalsOverlap({ first: lastDay, second: newYear })).toBe(
            false,
        );
        const empty = {
            start: new Date(0),
            end: new Date(0),
        };
        expect(doIntervalsOverlap({ first: empty, second: empty })).toBe(false);
        expect(
            doIntervalsOverlap({
                first: empty,
                second: empty,
                countTouchingAsOverlap: true,
            }),
        ).toBe(true);
    });

    it("returns false when an interval is invalid", () => {
        expect(
            doIntervalsOverlap({
                first: { start: new Date(5), end: new Date(1) },
                second: { start: new Date(0), end: new Date(2) },
            }),
        ).toBe(false);
    });

    it("never overlaps an empty interval unless touching counts", () => {
        const wide = { start: new Date(0), end: new Date(10) };
        const empty = { start: new Date(5), end: new Date(5) };
        expect(doIntervalsOverlap({ first: empty, second: wide })).toBe(false);
        expect(doIntervalsOverlap({ first: wide, second: empty })).toBe(false);
        expect(
            doIntervalsOverlap({
                first: empty,
                second: wide,
                countTouchingAsOverlap: true,
            }),
        ).toBe(true);
    });

    it("reads date strings", () => {
        expect(
            doIntervalsOverlap({
                first: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-01-03T00:00:00Z",
                },
                second: {
                    start: "2026-01-02T00:00:00Z",
                    end: "2026-01-04T00:00:00Z",
                },
            }),
        ).toBe(true);
    });

    it("does not mutate frozen inputs", () => {
        const firstStart = new Date(0);
        const firstEnd = new Date(10);
        const secondStart = new Date(5);
        const secondEnd = new Date(15);
        const input = Object.freeze({
            first: Object.freeze({ start: firstStart, end: firstEnd }),
            second: Object.freeze({ start: secondStart, end: secondEnd }),
        });

        expect(doIntervalsOverlap(input)).toBe(true);
        expect(firstStart.getTime()).toBe(0);
        expect(firstEnd.getTime()).toBe(10);
        expect(secondStart.getTime()).toBe(5);
        expect(secondEnd.getTime()).toBe(15);
    });

    it("reads a date-only string as midnight in the time zone", () => {
        const call = {
            first: { start: "2024-03-10", end: "2024-03-11" },
            second: {
                start: "2024-03-11T01:00:00Z",
                end: "2024-03-11T02:00:00Z",
            },
        };

        expect(
            doIntervalsOverlap({ ...call, timeZone: "America/New_York" }),
        ).toBe(true);
        expect(doIntervalsOverlap({ ...call, timeZone: "UTC" })).toBe(false);
        expect(doIntervalsOverlap({ ...call, timeZone: "Mars/Base" })).toBe(
            false,
        );
    });
});
