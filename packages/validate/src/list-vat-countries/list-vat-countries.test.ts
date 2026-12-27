import { describe, expect, it } from "vitest";
import { listVatCountries } from "./list-vat-countries.js";

describe("listVatCountries", () => {
    it("returns the checksum countries and the pattern countries", () => {
        const countries = listVatCountries();
        expect(countries).toEqual([...countries].sort());
        expect(countries).toContain("BE");
        expect(countries).toContain("GB");
        expect(countries).toContain("NL");
        expect(countries).toContain("EL");
        expect(countries).toContain("XI");
        expect(countries.includes("DE")).toBe(true);
        expect(countries.includes("GR")).toBe(false);
    });

    it("returns a new array on every call", () => {
        const first = listVatCountries();
        first.push("ZZ");
        expect(listVatCountries()).not.toContain("ZZ");
    });
});
