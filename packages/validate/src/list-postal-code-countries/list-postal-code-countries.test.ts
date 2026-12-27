import { describe, expect, it } from "vitest";
import { listPostalCodeCountries } from "./list-postal-code-countries.js";

describe("listPostalCodeCountries", () => {
    it("returns sorted country codes", () => {
        const countries = listPostalCodeCountries();
        expect(countries).toContain("US");
        expect(countries).toContain("DE");
        expect(countries).toContain("GB");
        expect(countries.includes("IN")).toBe(true);
        expect(countries.includes("ZZ")).toBe(false);
        expect(countries).toEqual([...countries].sort());
    });

    it("returns a new array on every call", () => {
        const first = listPostalCodeCountries();
        first.push("ZZ");
        expect(listPostalCodeCountries()).not.toContain("ZZ");
    });
});
