import { describe, expect, it } from "vitest";
import { createMoney } from "./create-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("createMoney", () => {
    it("creates a value with a capital code", () => {
        expect(createMoney({ amount: 5, currency: "eur" })).toEqual({
            amount: 5,
            currency: "EUR",
        });
        expect(createMoney(usd(-0)).amount).toBe(0);
    });

    it("refuses a missing amount instead of reading it as 0", () => {
        for (const amount of [null, undefined, "", false, true, [], "1234"]) {
            expect(() => createMoney(usd(amount as never))).toThrow(
                "createMoney: amount must be a safe integer",
            );
        }
    });

    it("refuses a bad amount or code", () => {
        expect(() => createMoney(usd(1.5))).toThrow(
            "createMoney: amount must be a safe integer",
        );
        expect(() => createMoney({ amount: 1, currency: "US" })).toThrow(
            "createMoney: currency must be a three-letter currency code, received US",
        );
    });
});
