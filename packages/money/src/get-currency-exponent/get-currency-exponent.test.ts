import { describe, expect, it } from "vitest";
import { getCurrencyExponent } from "./get-currency-exponent.js";

describe("getCurrencyExponent", () => {
    it("follows ISO 4217", () => {
        for (const [code, digits] of [
            ["JPY", 0],
            ["KRW", 0],
            ["ISK", 0],
            ["USD", 2],
            ["HUF", 2],
            ["IDR", 2],
            ["COP", 2],
            ["PKR", 2],
            ["KWD", 3],
            ["IQD", 3],
            ["CLF", 4],
            ["xau", 2],
            ["ZZZ", 2],
        ] as const) {
            expect(getCurrencyExponent(code)).toBe(digits);
        }
    });

    it("refuses what is not a code", () => {
        expect(() => getCurrencyExponent("$")).toThrow(
            "getCurrencyExponent: currency must be",
        );
    });
});
