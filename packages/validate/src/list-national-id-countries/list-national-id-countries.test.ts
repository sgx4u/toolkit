import { describe, expect, it } from "vitest";
import { listNationalIdCountries } from "./list-national-id-countries.js";

describe("listNationalIdCountries", () => {
    it("returns sorted country codes", () => {
        const countries = listNationalIdCountries();
        expect(countries).toContain("IN");
        expect(countries).toContain("BR");
        expect(countries.includes("ZZ")).toBe(false);
        expect(countries).toEqual([...countries].sort());
    });

    it("returns a new array on every call", () => {
        const first = listNationalIdCountries();
        first.push("ZZ");
        expect(listNationalIdCountries()).not.toContain("ZZ");
    });
});
