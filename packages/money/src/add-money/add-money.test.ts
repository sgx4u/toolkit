import { describe, expect, it } from "vitest";
import { addMoney } from "./add-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("addMoney", () => {
    it("works on minor units", () => {
        expect(addMoney({ first: usd(250), second: usd(75) })).toEqual(
            usd(325),
        );
    });

    it("refuses mixed currencies and unsafe results", () => {
        expect(() =>
            addMoney({ first: usd(1), second: { amount: 1, currency: "EUR" } }),
        ).toThrow("addMoney: second.currency must be USD, received EUR");
        expect(() =>
            addMoney({ first: usd(Number.MAX_SAFE_INTEGER), second: usd(1) }),
        ).toThrow("safe integer");
    });
});
