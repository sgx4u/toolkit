import { describe, expect, it } from "vitest";
import { spellCurrency } from "./spell-currency.js";

describe("spellCurrency", () => {
    it.each([
        [1, "USD", "one dollar"],
        [1.01, "usd", "one dollar and one cent"],
        [2.5, "USD", "two dollars and fifty cents"],
        [0.5, "USD", "fifty cents"],
        [-0.01, "INR", "minus one paisa"],
        [0.5, "NZD", "fifty cents"],
        [2, "BRL", "two reais"],
        [1.5, "SEK", "one krona and fifty öre"],
        [0.5, "XYZ", "zero XYZ and fifty minor units"],
        [0, "EUR", "zero euros"],
        [-2, "EUR", "minus two euros"],
        [-0.001, "USD", "zero dollars"],
        [0.01, "GBP", "one penny"],
        [1.999, "INR", "two rupees"],
        [1234.6, "JPY", "one thousand two hundred thirty-five yen"],
        [1.001, "KWD", "one dinar and one fils"],
        [2.5, "XYZ", "two XYZ and fifty minor units"],
        [3, "CHF", "three francs"],
        [1.5, "PKR", "one rupee and fifty paisa"],
        [0.4, "PKR", "forty paisa"],
        [0.25, "IDR", "twenty-five sen"],
        [1.5, "COP", "one peso and fifty centavos"],
        [1.5, "CLP", "two pesos"],
    ])("writes %d %s", (amount, currency, expected) => {
        expect(spellCurrency({ amount, currency })).toBe(expected);
    });

    it("groups by lakh and crore", () => {
        const input = Object.freeze({
            amount: 10_000_000,
            currency: "INR",
            system: "indian" as const,
        });
        expect(spellCurrency(input)).toBe("one crore rupees");
    });

    it.each([
        [Number.NaN, "USD"],
        [Number.POSITIVE_INFINITY, "USD"],
        [1e21, "USD"],
        [1, ""],
        [1, "US"],
        [1, "US$"],
    ])("gives undefined for %d %j", (amount, currency) => {
        expect(spellCurrency({ amount, currency })).toBeUndefined();
    });

    it("rounds half up as the amount is written", () => {
        expect(spellCurrency({ amount: 1.005, currency: "USD" })).toBe(
            "one dollar and one cent",
        );
        expect(spellCurrency({ amount: 1.255, currency: "USD" })).toBe(
            "one dollar and twenty-six cents",
        );
        expect(spellCurrency({ amount: -0.995, currency: "USD" })).toBe(
            "minus one dollar",
        );
        expect(spellCurrency({ amount: 2.5, currency: "JPY" })).toBe(
            "three yen",
        );
        expect(spellCurrency({ amount: 1e-7, currency: "USD" })).toBe(
            "zero dollars",
        );
    });
});
