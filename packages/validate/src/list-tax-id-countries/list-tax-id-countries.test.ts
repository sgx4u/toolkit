import { describe, expect, it } from "vitest";
import { listTaxIdCountries } from "./list-tax-id-countries.js";

describe("listTaxIdCountries", () => {
    it("returns sorted country codes", () => {
        const countries = listTaxIdCountries();
        expect(countries).toContain("IN");
        expect(countries).toContain("DE");
        expect(countries.includes("ZZ")).toBe(false);
        expect(countries).toEqual([...countries].sort());
    });

    it("returns a new array on every call", () => {
        const first = listTaxIdCountries();
        first.push("ZZ");
        expect(listTaxIdCountries()).not.toContain("ZZ");
    });
});
