import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../data/countries.data.js";
import { getCountriesByCallingCode } from "./get-countries-by-calling-code.js";

const codes = (callingCode: string) =>
    getCountriesByCallingCode(callingCode).map((country) => country.alpha2);

describe("getCountriesByCallingCode", () => {
    it("gives the main country first", () => {
        expect(codes("+1").slice(0, 1)).toEqual(["US"]);
        expect(codes("+1")).toContain("CA");
        expect(codes("7")).toEqual(["RU", "KZ"]);
        expect(codes("+91")).toEqual(["IN"]);
        expect(codes("383")).toEqual(["XK"]);
    });

    it("finds every country by its own code", () => {
        for (const country of COUNTRIES) {
            if (country.callingCode === undefined) continue;
            expect(codes(country.callingCode)).toContain(country.alpha2);
        }
    });

    it("is empty for other text", () => {
        for (const text of ["", "+", "0", "999", "+1 264", "constructor"]) {
            expect(codes(text)).toEqual([]);
        }
    });
});
