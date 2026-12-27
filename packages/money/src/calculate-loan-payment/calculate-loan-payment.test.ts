import { describe, expect, it } from "vitest";
import { calculateLoanPayment } from "./calculate-loan-payment.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("calculateLoanPayment", () => {
    it("matches the PMT example of Excel", () => {
        // https://support.microsoft.com/en-us/office/pmt-function-0214da64-9a63-4996-bc20-214433fa6441
        expect(
            calculateLoanPayment({
                principal: usd(1000000),
                rate: 8,
                payments: 10,
            }),
        ).toEqual(usd(103703));
    });

    it("divides the principal when there is no interest", () => {
        expect(
            calculateLoanPayment({
                principal: usd(1000),
                rate: 0,
                payments: 3,
            }),
        ).toEqual(usd(333));
    });

    it("rounds an exact half up", () => {
        expect(
            calculateLoanPayment({
                principal: usd(10),
                rate: 5,
                payments: 1,
                paymentsPerYear: 1,
            }),
        ).toEqual(usd(11));
    });

    it("agrees with floating point for a very long loan", () => {
        expect(
            calculateLoanPayment({
                principal: usd(10_000_000),
                rate: 6,
                payments: 12_000,
            }),
        ).toEqual(usd(50_000));
    });

    it("refuses", () => {
        for (const bad of [
            { rate: -1, payments: 1 },
            { rate: 1, payments: 0 },
            { rate: 1, payments: 1.5 },
            { rate: 1, payments: 12_001 },
            { rate: 1, payments: 1, paymentsPerYear: 0 },
        ]) {
            expect(() =>
                calculateLoanPayment({ principal: usd(100), ...bad }),
            ).toThrow(RangeError);
        }
        expect(() =>
            calculateLoanPayment({ principal: usd(-1), rate: 1, payments: 1 }),
        ).toThrow("principal.amount must be 0 or more");
    });
});
