import { describe, expect, it } from "vitest";
import { addTaxes } from "./add-taxes.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("addTaxes", () => {
    it("charges each tax on the net, or on top of those before", () => {
        expect(
            addTaxes({
                net: usd(10000),
                taxes: [
                    { name: "GST", rate: 5 },
                    { name: "QST", rate: 9.975 },
                ],
            }),
        ).toEqual({
            net: usd(10000),
            taxes: [
                { name: "GST", amount: usd(500) },
                { name: "QST", amount: usd(998) },
            ],
            tax: usd(1498),
            gross: usd(11498),
        });
        expect(
            addTaxes({
                net: usd(10000),
                taxes: [
                    { name: "GST", rate: 10 },
                    { name: "cess", rate: 10, isCompound: true },
                ],
            }).taxes[1]?.amount,
        ).toEqual(usd(1100));
        // More tax than the price, as on tobacco.
        expect(
            addTaxes({ net: usd(100), taxes: [{ name: "duty", rate: 250 }] })
                .gross,
        ).toEqual(usd(350));
        expect(addTaxes({ net: usd(100), taxes: [] })).toEqual({
            net: usd(100),
            taxes: [],
            tax: usd(0),
            gross: usd(100),
        });
    });

    it("takes 100 taxes", () => {
        const taxes = Array.from({ length: 100 }, () => ({
            name: "a",
            rate: 1,
        }));

        expect(addTaxes({ net: usd(100), taxes }).tax).toEqual(usd(100));
    });

    it("refuses too many taxes or a bad rate", () => {
        expect(() =>
            addTaxes({
                net: usd(1),
                taxes: Array.from({ length: 101 }, () => ({
                    name: "a",
                    rate: 1,
                })),
            }),
        ).toThrow("addTaxes: taxes must be a list of at most 100");
        expect(() =>
            addTaxes({ net: usd(1), taxes: [{ name: "a", rate: -1 }] }),
        ).toThrow("addTaxes: rate must be");
    });
});
