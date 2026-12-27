import { describe, expect, it } from "vitest";
import { calculateInternalRateOfReturn } from "./calculate-internal-rate-of-return.js";

const flow = (amount: number, date: string) => ({
    amount: { amount, currency: "USD" },
    date: new Date(date),
});

describe("calculateInternalRateOfReturn", () => {
    it("matches the XIRR example of Excel", () => {
        // https://support.microsoft.com/en-us/office/xirr-function-de1242ec-6477-445b-b11b-a303ad9adc9d
        const rate = calculateInternalRateOfReturn([
            flow(-1000000, "2008-01-01"),
            flow(275000, "2008-03-01"),
            flow(425000, "2008-10-30"),
            flow(325000, "2009-02-15"),
            flow(275000, "2009-04-01"),
        ]);

        expect(rate).toBeCloseTo(37.3362535, 5);
    });

    it("finds gains, losses and no change, in any order", () => {
        expect(
            calculateInternalRateOfReturn([
                flow(110000, "2026-01-01"),
                flow(-100000, "2025-01-01"),
            ]),
        ).toBeCloseTo(10, 8);
        expect(
            calculateInternalRateOfReturn([
                flow(-100000, "2025-01-01"),
                flow(50000, "2026-01-01"),
            ]),
        ).toBeCloseTo(-50, 8);
        expect(
            calculateInternalRateOfReturn([
                flow(-5, "2025-01-01"),
                flow(5, "2026-01-01"),
            ]),
        ).toBe(0);
    });

    it("handles large rates and long spans", () => {
        expect(
            calculateInternalRateOfReturn([
                flow(-100, "2025-01-01"),
                flow(200, "2025-02-01"),
            ]),
        ).toBeGreaterThan(100_000);
        expect(
            calculateInternalRateOfReturn([
                flow(-100, "1900-01-01"),
                flow(1, "2100-01-01"),
            ]),
        ).toBeCloseTo(-2.27, 1);
    });

    it("adds up the flows of a day before it looks for a rate", () => {
        // Over 70 years every later value is too small for a number to hold.
        expect(
            calculateInternalRateOfReturn([
                flow(-100, "1960-01-01"),
                flow(100, "1960-01-01"),
                flow(5, "2030-01-01"),
            ]),
        ).toBeUndefined();
        expect(
            calculateInternalRateOfReturn([
                flow(-100, "1960-01-01"),
                flow(100, "1960-01-01"),
                flow(-100, "2030-01-01"),
                flow(110, "2031-01-01"),
            ]),
        ).toBeCloseTo(10, 8);
    });

    it("finds no false rate far from the first flow", () => {
        for (const flows of [
            // The first day adds up to 0, and the loss of a day has no rate.
            [
                flow(-100, "1870-01-01"),
                flow(100, "1870-01-01"),
                flow(-1_000_000_000, "1970-01-02"),
                flow(1, "1970-01-01"),
            ],
            [
                flow(1, "1870-01-01"),
                flow(-100, "1970-01-01"),
                flow(100, "1971-02-05"),
            ],
            // Both signs over 70 years, and gains that no rate can undo.
            [
                flow(1000, "1960-01-01"),
                flow(-1, "2029-01-01"),
                flow(1000, "2030-01-01"),
            ],
        ]) {
            expect(calculateInternalRateOfReturn(flows)).toBeUndefined();
        }
    });

    it("has no rate without both signs and two days", () => {
        for (const flows of [
            [],
            [flow(1, "2025-01-01")],
            [flow(1, "2025-01-01"), flow(2, "2026-01-01")],
            [flow(-1, "2025-01-01"), flow(2, "2025-01-01")],
            // Past the ends of the search, a gain and a loss.
            [flow(-1, "2025-01-01"), flow(1_000_000_000, "2025-01-02")],
            [flow(-1_000_000_000, "2025-01-01"), flow(1, "2025-01-02")],
        ]) {
            expect(calculateInternalRateOfReturn(flows)).toBeUndefined();
        }
    });

    it("gives the rate nearest to 0 of several", () => {
        // The value of the flows is 0 at -50% and at 80%.
        expect(
            calculateInternalRateOfReturn([
                flow(1000, "2025-01-01"),
                flow(-2300, "2026-01-01"),
                flow(900, "2027-01-01"),
            ]),
        ).toBeCloseTo(80, 8);
    });

    it("takes 10000 flows", () => {
        const flows = [
            ...Array.from({ length: 9999 }, () => flow(-100, "2025-01-01")),
            flow(1_099_890, "2026-01-01"),
        ];

        expect(calculateInternalRateOfReturn(flows)).toBeCloseTo(10, 9);
    });

    it("refuses bad flows", () => {
        expect(() =>
            calculateInternalRateOfReturn([
                flow(-1, "2025-01-01"),
                {
                    amount: { amount: 2, currency: "EUR" },
                    date: new Date("2026-01-01"),
                },
            ]),
        ).toThrow("amount.currency must be USD");
        expect(() => calculateInternalRateOfReturn([flow(1, "nope")])).toThrow(
            "date must be a valid date",
        );
        expect(() =>
            calculateInternalRateOfReturn([flow(1.5, "2025-01-01")]),
        ).toThrow("amount.amount must be");
        expect(() =>
            calculateInternalRateOfReturn(
                Array.from({ length: 10_001 }, () => flow(1, "2025-01-01")),
            ),
        ).toThrow("at most 10000 flows");
    });
});
