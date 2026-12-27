import { describe, expect, it } from "vitest";
import { sumMoneyByCurrency } from "./sum-money-by-currency.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("sumMoneyByCurrency", () => {
    it("totals each currency in order of first use", () => {
        expect(
            sumMoneyByCurrency([
                usd(5),
                { amount: 7, currency: "EUR" },
                usd(1),
            ]),
        ).toEqual([usd(6), { amount: 7, currency: "EUR" }]);
        expect(sumMoneyByCurrency([])).toEqual([]);
    });

    it("refuses what is not money", () => {
        expect(() => sumMoneyByCurrency([usd(0.5)])).toThrow(
            "sumMoneyByCurrency: values.amount",
        );
    });
});
