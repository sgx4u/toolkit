import { describe, expect, it } from "vitest";
import { listPhoneNumberCountries } from "./list-phone-number-countries.js";

describe("listPhoneNumberCountries", () => {
    it("returns sorted country codes", () => {
        const countries = listPhoneNumberCountries();
        expect(countries).toContain("US");
        expect(countries).toContain("IN");
        expect(countries).toContain("GB");
        expect(countries.includes("ZZ")).toBe(false);
        expect(countries).toEqual([...countries].sort());
        expect(countries.length).toBeGreaterThan(200);
    });

    it("returns a new array on every call", () => {
        const first = listPhoneNumberCountries();
        first.push("ZZ");
        expect(listPhoneNumberCountries()).not.toContain("ZZ");
    });
});
