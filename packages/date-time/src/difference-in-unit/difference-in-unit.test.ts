import { describe, expect, it } from "vitest";
import { differenceInUnit } from "./difference-in-unit.js";

describe("differenceInUnit", () => {
    it("matches every example", () => {
        expect(
            differenceInUnit({
                later: "2026-03-01T00:00:00Z",
                earlier: "2026-01-31T00:00:00Z",
                unit: "month",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(
            differenceInUnit({
                later: "2026-01-01T01:30:00Z",
                earlier: "2026-01-01T00:00:00Z",
                unit: "hour",
                timeZone: "UTC",
                rounding: "round",
            }),
        ).toBe(2);
        expect(
            differenceInUnit({
                later: "2024-03-01T00:00:00Z",
                earlier: "2024-02-28T00:00:00Z",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBe(2);
        expect(
            differenceInUnit({
                later: "2025-02-28T00:00:00Z",
                earlier: "2024-02-29T00:00:00Z",
                unit: "year",
                timeZone: "UTC",
            }),
        ).toBe(1);
    });

    it("returns a negative count and covers the other rounding modes", () => {
        expect(
            differenceInUnit({
                later: "2026-01-01T00:00:00Z",
                earlier: "2026-01-01T01:30:00Z",
                unit: "hour",
                timeZone: "UTC",
            }),
        ).toBe(-1);
        expect(
            differenceInUnit({
                later: "2026-01-01T01:30:00Z",
                earlier: "2026-01-01T00:00:00Z",
                unit: "hour",
                timeZone: "UTC",
                rounding: "floor",
            }),
        ).toBe(1);
        expect(
            differenceInUnit({
                later: "2026-01-01T01:30:00Z",
                earlier: "2026-01-01T00:00:00Z",
                unit: "hour",
                timeZone: "UTC",
                rounding: "ceil",
            }),
        ).toBe(2);
    });

    it("returns undefined for unusable values", () => {
        expect(
            differenceInUnit({
                later: "2024-02-30",
                earlier: "2026-01-01T00:00:00Z",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input dates", () => {
        const later = new Date("2026-03-01T00:00:00Z");
        const earlier = new Date("2026-01-31T00:00:00Z");
        const times = [later.getTime(), earlier.getTime()];

        expect(
            differenceInUnit({
                later,
                earlier,
                unit: "month",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect([later.getTime(), earlier.getTime()]).toEqual(times);
    });
});
