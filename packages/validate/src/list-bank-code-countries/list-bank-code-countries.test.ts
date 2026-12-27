import { describe, expect, it } from "vitest";
import { listBankCodeCountries } from "./list-bank-code-countries.js";

describe("listBankCodeCountries", () => {
    it("returns sorted country codes", () => {
        const countries = listBankCodeCountries();
        expect(countries).toContain("GB");
        expect(countries).toContain("US");
        expect(countries).toContain("IN");
        expect(countries.includes("ZZ")).toBe(false);
        expect(countries).toEqual([...countries].sort());
    });

    it("returns a new array on every call", () => {
        const first = listBankCodeCountries();
        first.push("ZZ");
        expect(listBankCodeCountries()).not.toContain("ZZ");
    });
});
