import { describe, expect, it } from "vitest";
import { subtractMoney } from "./subtract-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("subtractMoney", () => {
    it("works on minor units", () => {
        expect(subtractMoney({ first: usd(250), second: usd(300) })).toEqual(
            usd(-50),
        );
    });

    it("refuses mixed currencies and unsafe results", () => {
        expect(() =>
            subtractMoney({
                first: usd(1),
                second: { amount: 1, currency: "EUR" },
            }),
        ).toThrow("subtractMoney: second.currency must be USD, received EUR");
        expect(() =>
            subtractMoney({
                first: usd(Number.MAX_SAFE_INTEGER),
                second: usd(-1),
            }),
        ).toThrow("safe integer");
    });
});
