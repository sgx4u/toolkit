import { describe, expect, it } from "vitest";
import { listLicensePlateCountries } from "./list-license-plate-countries.js";

describe("listLicensePlateCountries", () => {
    it("returns sorted country codes", () => {
        const countries = listLicensePlateCountries();
        expect(countries).toContain("IN");
        expect(countries).toContain("DE");
        expect(countries.includes("ZZ")).toBe(false);
        expect(countries).toEqual([...countries].sort());
    });

    it("returns a new array on every call", () => {
        const first = listLicensePlateCountries();
        first.push("ZZ");
        expect(listLicensePlateCountries()).not.toContain("ZZ");
    });
});
