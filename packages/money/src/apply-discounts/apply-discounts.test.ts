import { describe, expect, it } from "vitest";
import { applyDiscounts } from "./apply-discounts.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("applyDiscounts", () => {
    it("applies them in order and reports each", () => {
        expect(
            applyDiscounts({
                money: usd(10000),
                discounts: [{ percent: 10 }, { amount: usd(500) }],
            }),
        ).toEqual({
            total: usd(8500),
            discount: usd(1500),
            discounts: [usd(1000), usd(500)],
        });
        expect(
            applyDiscounts({
                money: usd(100),
                discounts: [{ amount: usd(80) }, { amount: usd(80) }],
            }).discounts,
        ).toEqual([usd(80), usd(20)]);
        expect(
            applyDiscounts({ money: usd(100), discounts: [] }).total,
        ).toEqual(usd(100));
    });

    it("refuses a negative price", () => {
        expect(() =>
            applyDiscounts({ money: usd(-1), discounts: [{ percent: 1 }] }),
        ).toThrow("applyDiscounts: money.amount must be 0 or more");
    });

    it("refuses a negative price without discounts", () => {
        expect(() =>
            applyDiscounts({
                money: { amount: -100, currency: "USD" },
                discounts: [],
            }),
        ).toThrow(RangeError);
    });

    it("limits a percentage of what is left", () => {
        expect(
            applyDiscounts({
                money: usd(10000),
                discounts: [
                    { amount: usd(5000) },
                    { percent: 50, maximum: usd(3000) },
                    { percent: 50, maximum: usd(3000) },
                ],
            }).discounts,
        ).toEqual([usd(5000), usd(2500), usd(1250)]);
    });

    it("gives 0, not -0, for a price of -0", () => {
        const money = { amount: -0, currency: "USD" };
        const result = applyDiscounts({
            money,
            discounts: [{ amount: money }],
        });
        expect(result.total.amount).toBe(0);
        expect(result.discount.amount).toBe(0);
        expect(result.discounts[0]!.amount).toBe(0);
    });
});
