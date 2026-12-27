import { describe, expect, it } from "vitest";
import { applyDiscount } from "./apply-discount.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("applyDiscount", () => {
    it("takes a percentage or an amount, never below zero", () => {
        expect(
            applyDiscount({ money: usd(1999), discount: { percent: 15 } }),
        ).toEqual(usd(1699));
        expect(
            applyDiscount({ money: usd(500), discount: { amount: usd(900) } }),
        ).toEqual(usd(0));
        expect(
            applyDiscount({ money: usd(500), discount: { percent: 100 } }),
        ).toEqual(usd(0));
    });

    it("refuses a bad price or discount", () => {
        for (const percent of [-1, 101, Number.NaN]) {
            expect(() =>
                applyDiscount({ money: usd(1), discount: { percent } }),
            ).toThrow("discount.percent must be");
        }
        expect(() =>
            applyDiscount({ money: usd(-1), discount: { percent: 1 } }),
        ).toThrow("the price to discount must be 0 or more");
        expect(() =>
            applyDiscount({ money: usd(1), discount: { amount: usd(-1) } }),
        ).toThrow("discount.amount.amount must be 0 or more");
        expect(() =>
            applyDiscount({
                money: usd(1),
                discount: { amount: { amount: 1, currency: "EUR" } },
            }),
        ).toThrow("discount.amount.currency must be USD");
    });

    it("limits a percentage to its maximum", () => {
        const take = (amount: number, percent: number, maximum: number) =>
            applyDiscount({
                money: usd(amount),
                discount: { percent, maximum: usd(maximum) },
            }).amount;
        expect(take(40000, 20, 5000)).toBe(35000);
        expect(take(10000, 20, 5000)).toBe(8000);
        expect(take(10000, 20, 0)).toBe(10000);
        // 2.5 rounds to 3 before the maximum of 3 is compared.
        expect(take(25, 10, 3)).toBe(22);
        expect(take(100, 100, 500)).toBe(0);
    });

    it("refuses a bad maximum", () => {
        expect(() =>
            applyDiscount({
                money: usd(1),
                discount: { percent: 1, maximum: usd(-1) },
            }),
        ).toThrow("applyDiscount: discount.maximum.amount must be 0 or more");
        expect(() =>
            applyDiscount({
                money: usd(1),
                discount: {
                    percent: 1,
                    maximum: { amount: 1, currency: "EUR" },
                },
            }),
        ).toThrow("applyDiscount: discount.maximum.currency must be USD");
    });

    it("gives 0, not -0, for a price of -0", () => {
        const money = { amount: -0, currency: "USD" };
        const price = applyDiscount({ money, discount: { percent: 10 } });
        expect(price.amount).toBe(0);
    });
});
