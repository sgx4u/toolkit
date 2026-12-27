import { describe, expect, it } from "vitest";
import { sumMoney } from "./sum-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("sumMoney", () => {
    it("adds a list, or gives a zero for an empty one", () => {
        expect(sumMoney([usd(250), usd(75)])).toEqual(usd(325));
        expect(sumMoney({ values: [usd(2)] })).toEqual(usd(2));
        expect(sumMoney({ values: [], currency: "EUR" })).toEqual({
            amount: 0,
            currency: "EUR",
        });
        expect(
            sumMoney([usd(Number.MAX_SAFE_INTEGER), usd(1), usd(-1)]).amount,
        ).toEqual(Number.MAX_SAFE_INTEGER);
    });

    it("handles a long list", () => {
        expect(
            sumMoney(Array.from({ length: 200_000 }, () => usd(1))).amount,
        ).toEqual(200_000);
    });

    it("refuses", () => {
        expect(() => sumMoney([])).toThrow("sumMoney: currency must be");
        expect(() => sumMoney({ values: [], currency: "usd" })).toThrow(
            "sumMoney: currency must be",
        );
        expect(() =>
            sumMoney([usd(1), { amount: 1, currency: "EUR" }]),
        ).toThrow("values.currency must be USD");
        expect(() => sumMoney({ values: [usd(1)], currency: "EUR" })).toThrow(
            "values.currency must be EUR",
        );
    });
});
