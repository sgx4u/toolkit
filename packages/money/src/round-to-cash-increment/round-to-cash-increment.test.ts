import { describe, expect, it } from "vitest";
import { roundToCashIncrement } from "./round-to-cash-increment.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("roundToCashIncrement", () => {
    it("rounds to the coin", () => {
        expect(
            roundToCashIncrement({ money: usd(1232), increment: "0.05" }),
        ).toEqual(usd(1230));
        expect(
            roundToCashIncrement({ money: usd(1233), increment: 0.05 }),
        ).toEqual(usd(1235));
        expect(
            roundToCashIncrement({ money: usd(1250), increment: 1 }),
        ).toEqual(usd(1300));
        expect(
            roundToCashIncrement({
                money: usd(1201),
                increment: 1,
                mode: "ceil",
            }),
        ).toEqual(usd(1300));
    });

    it("refuses a bad increment", () => {
        expect(() =>
            roundToCashIncrement({ money: usd(1), increment: 0 }),
        ).toThrow("increment must be above 0");
        expect(() =>
            roundToCashIncrement({ money: usd(1), increment: "0.005" }),
        ).toThrow("increment must be a decimal with at most 2");
    });
});
