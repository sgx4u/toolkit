import { describe, expect, it } from "vitest";
import { extractTax } from "./extract-tax.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("extractTax", () => {
    it("keeps the parts adding up", () => {
        expect(extractTax({ gross: usd(11800), rate: 18 })).toEqual({
            net: usd(10000),
            tax: usd(1800),
            gross: usd(11800),
        });
        expect(extractTax({ gross: usd(100), rate: 19 })).toEqual({
            net: usd(84),
            tax: usd(16),
            gross: usd(100),
        });
        for (let amount = -500; amount <= 500; amount += 1) {
            const { net, tax } = extractTax({
                gross: usd(amount),
                rate: 9.975,
            });

            expect(net.amount + tax.amount).toBe(amount);
        }
    });

    it("refuses a bad gross", () => {
        expect(() => extractTax({ gross: usd(1.5), rate: 1 })).toThrow(
            "extractTax: gross.amount",
        );
    });
});
