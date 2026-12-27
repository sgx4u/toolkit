import { describe, expect, it } from "vitest";
import { getFiscalYearInterval } from "./get-fiscal-year-interval.js";

describe("getFiscalYearInterval", () => {
    it("matches every documented example", () => {
        expect(
            getFiscalYearInterval({
                fiscalYear: 2027,
                fiscalYearStartMonth: 4,
                timeZone: "UTC",
            })?.start.toISOString(),
        ).toBe("2026-04-01T00:00:00.000Z");
        expect(
            getFiscalYearInterval({
                fiscalYear: 2027,
                fiscalYearStartMonth: 4,
                timeZone: "UTC",
            })?.end.toISOString(),
        ).toBe("2027-04-01T00:00:00.000Z");
        expect(
            getFiscalYearInterval({
                fiscalYear: 2026,
                fiscalYearStartMonth: 4,
                fiscalYearLabel: "start-year",
                timeZone: "UTC",
            })?.start.toISOString(),
        ).toBe("2026-04-01T00:00:00.000Z");
    });

    it("returns the half-open span labeled by the end year", () => {
        const startYear = getFiscalYearInterval({
            fiscalYear: 2026,
            fiscalYearStartMonth: 4,
            fiscalYearLabel: "start-year",
            timeZone: "UTC",
        });
        expect(startYear?.end.toISOString()).toBe("2027-04-01T00:00:00.000Z");
        const calendar = getFiscalYearInterval({
            fiscalYear: 2026,
            fiscalYearStartMonth: 1,
            timeZone: "UTC",
        });
        expect(calendar?.start.toISOString()).toBe("2026-01-01T00:00:00.000Z");
        expect(calendar?.end.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    });

    it("places midnight in America/New_York and Asia/Kolkata", () => {
        const newYork = getFiscalYearInterval({
            fiscalYear: 2027,
            fiscalYearStartMonth: 4,
            timeZone: "America/New_York",
        });
        expect(newYork?.start.toISOString()).toBe("2026-04-01T04:00:00.000Z");
        expect(newYork?.end.toISOString()).toBe("2027-04-01T04:00:00.000Z");
        const kolkata = getFiscalYearInterval({
            fiscalYear: 2027,
            fiscalYearStartMonth: 4,
            timeZone: "Asia/Kolkata",
        });
        expect(kolkata?.start.toISOString()).toBe("2026-03-31T18:30:00.000Z");
        expect(kolkata?.end.toISOString()).toBe("2027-03-31T18:30:00.000Z");
    });

    it("returns undefined when the start month, zone, or year is unusable", () => {
        expect(
            getFiscalYearInterval({
                fiscalYear: 2027,
                fiscalYearStartMonth: 13,
            }),
        ).toBeUndefined();
        expect(
            getFiscalYearInterval({
                fiscalYear: 2027.5,
                fiscalYearStartMonth: 4,
            }),
        ).toBeUndefined();
        expect(
            getFiscalYearInterval({
                fiscalYear: 2027,
                fiscalYearStartMonth: 4,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            getFiscalYearInterval({
                fiscalYear: 275_761,
                fiscalYearStartMonth: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            fiscalYear: 2027,
            fiscalYearStartMonth: 4,
            timeZone: "UTC",
        });
        const interval = getFiscalYearInterval(input);

        expect(interval?.start.toISOString()).toBe("2026-04-01T00:00:00.000Z");
        expect(input).toEqual({
            fiscalYear: 2027,
            fiscalYearStartMonth: 4,
            timeZone: "UTC",
        });
        expect(interval?.start).not.toBe(interval?.end);
    });
});
