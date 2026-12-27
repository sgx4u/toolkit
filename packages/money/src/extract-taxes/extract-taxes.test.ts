import { createSeededRandom } from "@sgx4u/number";
import { describe, expect, it } from "vitest";
import { extractTaxes } from "./extract-taxes.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

/** A repeatable random number below `limit`. */
function createRandom(): (limit: number) => number {
    const next = createSeededRandom(1);

    return (limit) => Math.floor(next() * limit);
}

const total = (values: { amount: number }[]) =>
    values.reduce((sum, { amount }) => sum + amount, 0);

describe("extractTaxes", () => {
    it("takes each tax out and leaves the rest as the net", () => {
        expect(
            extractTaxes({
                gross: usd(11800),
                taxes: [
                    { name: "CGST", rate: 9 },
                    { name: "SGST", rate: 9 },
                ],
            }),
        ).toEqual({
            net: usd(10000),
            taxes: [
                { name: "CGST", amount: usd(900) },
                { name: "SGST", amount: usd(900) },
            ],
            tax: usd(1800),
            gross: usd(11800),
        });
        expect(
            extractTaxes({
                gross: usd(12100),
                taxes: [
                    { name: "a", rate: 10 },
                    { name: "b", rate: 10, isCompound: true },
                ],
            }).net,
        ).toEqual(usd(10000));
    });

    it("never takes more than the price", () => {
        expect(
            extractTaxes({
                gross: usd(2),
                taxes: Array.from({ length: 3 }, (_, index) => ({
                    name: String(index),
                    rate: 100,
                })),
            }).net,
        ).toEqual(usd(0));
        expect(
            extractTaxes({
                gross: usd(-2),
                taxes: Array.from({ length: 3 }, (_, index) => ({
                    name: String(index),
                    rate: 100,
                })),
            }).net,
        ).toEqual(usd(0));
    });

    it("adds up for random inputs", () => {
        const random = createRandom();
        for (let round = 0; round < 1000; round += 1) {
            const amount = random(2_000_000) - 1_000_000;
            const taxes = Array.from({ length: random(5) }, () => ({
                name: "t",
                rate: random(400) / 8,
                isCompound: random(2) === 1,
            }));
            const result = extractTaxes({ gross: usd(amount), taxes });

            expect(total(result.taxes.map((tax) => tax.amount))).toBe(
                result.tax.amount,
            );
            expect(result.net.amount + result.tax.amount).toBe(amount);
        }
    });
});
