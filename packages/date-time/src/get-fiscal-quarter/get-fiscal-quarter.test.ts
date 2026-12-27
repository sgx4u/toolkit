import { describe, expect, it } from "vitest";
import { getFiscalQuarter } from "./get-fiscal-quarter.js";

const april = {
    date: "2026-04-01T00:00:00Z",
    fiscalYearStartMonth: 4,
    timeZone: "UTC",
} as const;

describe("getFiscalQuarter", () => {
    it("matches every documented example", () => {
        expect(
            getFiscalQuarter({
                date: "2026-04-01T00:00:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "UTC",
            }),
        ).toBe(1);
        expect(
            getFiscalQuarter({
                date: "2026-07-01T00:00:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "UTC",
            }),
        ).toBe(2);
        expect(
            getFiscalQuarter({
                date: "2026-03-31T00:00:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "UTC",
            }),
        ).toBe(4);
    });

    it("starts quarter 1 on the fiscal start month", () => {
        expect(
            getFiscalQuarter({ ...april, date: "2026-04-01T00:00:00Z" }),
        ).toBe(1);
        expect(
            getFiscalQuarter({ ...april, date: "2026-06-30T00:00:00Z" }),
        ).toBe(1);
        expect(
            getFiscalQuarter({ ...april, date: "2026-07-01T00:00:00Z" }),
        ).toBe(2);
        expect(
            getFiscalQuarter({ ...april, date: "2026-12-31T00:00:00Z" }),
        ).toBe(3);
        expect(
            getFiscalQuarter({ ...april, date: "2027-01-01T00:00:00Z" }),
        ).toBe(4);
        expect(
            getFiscalQuarter({ ...april, date: "2027-03-31T00:00:00Z" }),
        ).toBe(4);
        expect(
            getFiscalQuarter({
                ...april,
                fiscalYearLabel: "start-year",
            }),
        ).toBe(1);
    });

    it("keeps the quarter of the wall-clock date at a zone boundary", () => {
        expect(
            getFiscalQuarter({
                date: "2026-04-01T03:30:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "America/New_York",
            }),
        ).toBe(4);
        expect(
            getFiscalQuarter({
                date: "2026-04-01T04:00:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "America/New_York",
            }),
        ).toBe(1);
        expect(
            getFiscalQuarter({
                date: "2026-03-31T18:29:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(4);
        expect(
            getFiscalQuarter({
                date: "2026-03-31T18:30:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(1);
    });

    it("returns undefined when the start month, zone, or date is unusable", () => {
        expect(
            getFiscalQuarter({
                date: "2026-04-01T00:00:00Z",
                fiscalYearStartMonth: 13,
            }),
        ).toBeUndefined();
        expect(
            getFiscalQuarter({
                date: "nope",
                fiscalYearStartMonth: 4,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getFiscalQuarter({
                date: "2026-04-01T00:00:00Z",
                fiscalYearStartMonth: 4,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({ ...april });

        expect(getFiscalQuarter(input)).toBe(1);
        expect(input).toEqual(april);
    });
});
