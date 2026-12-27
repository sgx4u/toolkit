import { describe, expect, it } from "vitest";
import { CURRENCIES } from "../data/currencies.data.js";
import { getCurrency } from "./get-currency.js";

describe("getCurrency", () => {
    it("reads both codes", () => {
        expect(getCurrency("inr")).toEqual({
            code: "INR",
            numeric: "356",
            minorDigits: 2,
            name: "Indian Rupee",
        });
        expect(getCurrency("840")?.code).toBe("USD");
        expect(getCurrency("8")?.code).toBe("ALL");
        expect(getCurrency("36")?.code).toBe("AUD");
    });

    it.each([
        ["HUF", 2],
        ["IDR", 2],
        ["COP", 2],
        ["PKR", 2],
        ["IQD", 3],
        ["KWD", 3],
        ["JPY", 0],
        ["CLF", 4],
        ["XAU", undefined],
    ])("takes the minor digits of %s from ISO 4217", (code, digits) => {
        expect(getCurrency(code)?.minorDigits).toBe(digits);
    });

    it("returns undefined for an unknown code", () => {
        for (const code of ["", "DEM", "CNH", "US", "toString"]) {
            expect(getCurrency(code)).toBeUndefined();
        }
    });

    it("holds each code once", () => {
        expect(new Set(CURRENCIES.map((currency) => currency.code)).size).toBe(
            178,
        );
        expect(CURRENCIES).toHaveLength(178);
    });
});
