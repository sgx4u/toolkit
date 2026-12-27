import { describe, expect, it } from "vitest";
import { differenceInCalendarUnit } from "../difference-in-calendar-unit/difference-in-calendar-unit.js";
import { getBillingPeriod } from "../get-billing-period/get-billing-period.js";
import { getProrationFactor } from "./get-proration-factor.js";

describe("getProrationFactor", () => {
    it("measures elapsed time by default", () => {
        expect(
            getProrationFactor({
                period: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-02-01T00:00:00Z",
                },
                date: "2026-01-16T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0.5);
    });

    it("counts finished calendar days and leaves the day of date unused", () => {
        expect(
            getProrationFactor({
                period: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-02-01T00:00:00Z",
                },
                date: "2026-01-01T00:00:00Z",
                by: "day",
                timeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            getProrationFactor({
                period: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-02-01T00:00:00Z",
                },
                date: "2026-01-16T12:00:00Z",
                by: "day",
                timeZone: "UTC",
            }),
        ).toBe(15 / 31);
    });

    it("agrees with differenceInCalendarUnit on the used days", () => {
        const start = "2026-01-01T00:00:00Z";
        const end = "2026-02-01T00:00:00Z";
        const date = "2026-01-16T12:00:00Z";
        const used = differenceInCalendarUnit({
            later: date,
            earlier: start,
            unit: "day",
            timeZone: "UTC",
        });
        const total = differenceInCalendarUnit({
            later: end,
            earlier: start,
            unit: "day",
            timeZone: "UTC",
        });

        expect(
            getProrationFactor({
                period: { start, end },
                date,
                by: "day",
                timeZone: "UTC",
            }),
        ).toBe((used as number) / (total as number));
    });

    it("clamps a date outside the period", () => {
        const period = {
            start: "2026-01-01T00:00:00Z",
            end: "2026-02-01T00:00:00Z",
        };
        expect(
            getProrationFactor({
                period,
                date: "2025-12-31T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            getProrationFactor({
                period,
                date: "2026-02-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(
            getProrationFactor({
                period,
                date: "2026-03-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1);
    });

    it("reads a period from getBillingPeriod", () => {
        const period = getBillingPeriod({
            anchor: "2026-01-31T00:00:00Z",
            date: "2026-02-10T00:00:00Z",
            every: { months: 1 },
            timeZone: "UTC",
        });
        expect(period).toBeDefined();
        expect(
            getProrationFactor({
                period: period as { start: Date; end: Date },
                date: "2026-02-10T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeGreaterThan(0);
    });

    it("counts a local calendar day across a clock change", () => {
        expect(
            getProrationFactor({
                period: {
                    start: "2024-03-09T05:00:00Z",
                    end: "2024-03-12T04:00:00Z",
                },
                date: "2024-03-10T16:00:00Z",
                by: "day",
                timeZone: "America/New_York",
            }),
        ).toBe(1 / 3);
    });

    it("returns undefined for an empty or reversed period", () => {
        expect(
            getProrationFactor({
                period: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-01-01T00:00:00Z",
                },
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getProrationFactor({
                period: {
                    start: "2026-02-01T00:00:00Z",
                    end: "2026-01-01T00:00:00Z",
                },
                date: "2026-01-15T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getProrationFactor({
                period: {
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-02-01T00:00:00Z",
                },
                date: "2024-02-30",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});
