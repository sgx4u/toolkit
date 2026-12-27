import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { createInterval } from "./create-interval.js";

describe("createInterval", () => {
    it("builds a half-open interval without reusing the input dates", () => {
        const start = new Date("2026-01-01T00:00:00Z");
        const end = new Date("2026-01-02T00:00:00Z");
        const interval = createInterval({ start, end });
        expect(interval?.start).not.toBe(start);
        expect(interval?.end).not.toBe(end);
        expect(interval?.start.toISOString()).toBe("2026-01-01T00:00:00.000Z");
        expect(interval?.end.toISOString()).toBe("2026-01-02T00:00:00.000Z");
        expect(start.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    });

    it("matches the documented examples", () => {
        expect(
            createInterval({
                start: "2026-01-01T00:00:00Z",
                end: "2026-01-02T00:00:00Z",
            })?.start.toISOString(),
        ).toBe("2026-01-01T00:00:00.000Z");
        expect(
            createInterval({
                start: "2026-01-01",
                end: "2026-01-02",
                timeZone: "Asia/Tokyo",
            })?.start.toISOString(),
        ).toBe("2025-12-31T15:00:00.000Z");
    });

    it("allows an empty interval and spans a leap day into the next year", () => {
        const leapDay = new Date("2024-02-29T00:00:00Z");
        const empty = createInterval({ start: leapDay, end: leapDay });
        expect(empty?.start.getTime()).toBe(empty?.end.getTime());
        expect(empty?.start).not.toBe(leapDay);
        const intoMarch = createInterval({
            start: "2024-02-29T00:00:00Z",
            end: "2024-03-01T00:00:00Z",
        });
        expect(intoMarch).toBeDefined();
        expect(
            (intoMarch?.end.getTime() ?? 0) - (intoMarch?.start.getTime() ?? 0),
        ).toBe(MILLISECONDS_PER_DAY);
        const yearBoundary = createInterval({
            start: "2024-12-31T00:00:00Z",
            end: "2025-01-01T00:00:00Z",
        });
        expect(yearBoundary?.start.toISOString()).toBe(
            "2024-12-31T00:00:00.000Z",
        );
        expect(yearBoundary?.end.toISOString()).toBe(
            "2025-01-01T00:00:00.000Z",
        );
    });

    it("returns undefined for an inverted interval or a date that does not parse", () => {
        expect(createInterval({ start: 10, end: 0 })).toBeUndefined();
        expect(
            createInterval({
                start: "nope",
                end: "2024-01-02T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            createInterval({ start: new Date(Number.NaN), end: 1 }),
        ).toBeUndefined();
    });

    it("reads date-only strings as midnight in timeZone", () => {
        const interval = createInterval({
            start: "2026-01-01",
            end: "2026-01-02",
            timeZone: "Asia/Tokyo",
        });

        expect(interval?.start.toISOString()).toBe("2025-12-31T15:00:00.000Z");
        expect(interval?.end.toISOString()).toBe("2026-01-01T15:00:00.000Z");
        expect(
            createInterval({ start: 0, end: 1, timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("does not mutate frozen inputs", () => {
        const start = new Date("2026-01-01T00:00:00Z");
        const end = new Date("2026-01-02T00:00:00Z");
        const startTime = start.getTime();
        const endTime = end.getTime();
        const input = Object.freeze({ start, end, timeZone: "UTC" });

        createInterval(input);

        expect(start.getTime()).toBe(startTime);
        expect(end.getTime()).toBe(endTime);
        expect(input).toEqual({ start, end, timeZone: "UTC" });
    });
});
