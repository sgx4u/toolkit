import { describe, expect, it } from "vitest";
import { isMoney } from "./is-money.js";

describe("isMoney", () => {
    it("accepts a safe amount with a capital code", () => {
        expect(isMoney({ amount: 1, currency: "USD", note: "x" })).toEqual(
            true,
        );
        for (const value of [
            null,
            5,
            "USD",
            {},
            { amount: "1", currency: "USD" },
            { amount: 1.5, currency: "USD" },
            { amount: 1, currency: "usd" },
            { amount: 1 },
        ]) {
            expect(isMoney(value)).toBe(false);
        }
    });
});
