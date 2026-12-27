import { describe, expect, it } from "vitest";
import { listPassportNumberCountries } from "./list-passport-number-countries.js";

describe("listPassportNumberCountries", () => {
    it("returns sorted country codes", () => {
        const countries = listPassportNumberCountries();
        expect(countries).toContain("IN");
        expect(countries).toContain("US");
        expect(countries.includes("ZZ")).toBe(false);
        expect(countries).toEqual([...countries].sort());
    });

    it("returns a new array on every call", () => {
        const first = listPassportNumberCountries();
        first.push("ZZ");
        expect(listPassportNumberCountries()).not.toContain("ZZ");
    });
});
