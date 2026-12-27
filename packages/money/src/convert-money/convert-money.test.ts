import { describe, expect, it } from "vitest";
import { convertMoney } from "./convert-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("convertMoney", () => {
    it("allows for the digits of both currencies", () => {
        expect(
            convertMoney({ money: usd(1000), to: "jpy", rate: "151.235" }),
        ).toEqual({ amount: 1512, currency: "JPY" });
        expect(
            convertMoney({
                money: { amount: 1512, currency: "JPY" },
                to: "USD",
                rate: "0.0066",
            }),
        ).toEqual(usd(998));
        expect(
            convertMoney({ money: usd(100), to: "KWD", rate: 0.307 }),
        ).toEqual({ amount: 307, currency: "KWD" });
        expect(
            convertMoney({ money: usd(5), to: "EUR", rate: "0.5" }).amount,
        ).toEqual(2);
        expect(
            convertMoney({
                money: usd(5),
                to: "EUR",
                rate: "0.5",
                mode: "halfExpand",
            }).amount,
        ).toEqual(3);
    });

    it("refuses a bad rate", () => {
        for (const rate of [0, -1, Number.NaN, "x"]) {
            expect(() =>
                convertMoney({ money: usd(1), to: "EUR", rate }),
            ).toThrow("convertMoney: rate must be");
        }
    });
});
