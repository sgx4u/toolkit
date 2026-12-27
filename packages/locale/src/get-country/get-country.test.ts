import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../data/countries.data.js";
import { getCountry } from "./get-country.js";

describe("getCountry", () => {
    it("reads alpha-2, alpha-3 and numeric codes in any case", () => {
        for (const code of ["IN", "in", "ind", "IND", "356"]) {
            expect(getCountry(code)?.name).toBe("India");
        }
        expect(getCountry("8")?.alpha2).toBe("AL");
    });

    it("returns the whole record", () => {
        expect(getCountry("IN")).toEqual({
            alpha2: "IN",
            alpha3: "IND",
            numeric: "356",
            name: "India",
            continent: "AS",
            capital: "New Delhi",
            currencies: ["INR"],
            languages: ["hi", "en"],
            callingCode: "91",
            topLevelDomain: ".in",
        });
    });

    it("has present capitals without stray space", () => {
        expect(getCountry("KZ")?.capital).toBe("Astana");
        expect(getCountry("CW")?.capital).toBe("Willemstad");
        expect(getCountry("GQ")?.capital).toBe("Ciudad de la Paz");
        expect(getCountry("MS")?.capital).toBe("Brades");
        expect(getCountry("PW")?.capital).toBe("Ngerulmud");
        for (const { capital } of COUNTRIES) {
            expect(capital).toBe(capital?.trim());
        }
    });

    it("lists the languages official in the whole country", () => {
        expect([...(getCountry("ZA")?.languages ?? [])].sort()).toEqual(
            "af en nr ss st tn ts ve xh zu".split(" ").sort(),
        );
        expect(getCountry("CH")?.languages).toContain("rm");
        expect(getCountry("IQ")?.languages).toContain("ku");
        expect(getCountry("IN")?.languages).toEqual(["hi", "en"]);
        expect(getCountry("ES")?.languages).toEqual(["es"]);
    });

    it.each([
        ["AF", "fa ps"],
        ["UA", "uk"],
        ["IL", "he"],
        ["MG", "fr mg"],
        ["NG", "en"],
        ["DZ", "ar"],
        ["TN", "ar"],
        ["MA", "ar"],
        ["SN", "fr"],
        ["BF", "ff"],
        ["ML", "bm ff"],
        ["NE", "ha"],
        ["BW", "en"],
        ["MW", "en"],
        ["EC", "es"],
        ["PE", "es"],
        ["ER", "ti"],
        ["ET", "aa am om so ti"],
        ["FJ", "en fj hi"],
        ["NO", "nb nn no se"],
        ["VA", "it la"],
        ["FO", "da fo"],
        ["CW", "en nl"],
        ["MP", "ch en"],
        ["TF", "fr"],
    ])("lists the corrected languages of %s", (code, languages) => {
        expect([...(getCountry(code)?.languages ?? [])].sort()).toEqual(
            languages.split(" "),
        );
    });

    it("gives no domain where the root zone has none", () => {
        for (const code of ["BQ", "EH", "UM"]) {
            expect(getCountry(code)?.topLevelDomain).toBeUndefined();
        }
    });

    it("lists Timor-Leste in Asia", () => {
        expect(getCountry("TL")?.continent).toBe("AS");
    });

    it("returns undefined for an unknown code", () => {
        for (const code of ["", "UK", "ZZ", "0000", " IN", "constructor"]) {
            expect(getCountry(code)).toBeUndefined();
        }
    });

    it("lists Kosovo under its user-assigned code", () => {
        expect(getCountry("XK")).toMatchObject({
            alpha3: "XKX",
            name: "Kosovo",
            currencies: ["EUR"],
        });
        expect(getCountry("XK")?.numeric).toBeUndefined();
    });

    it("holds the 249 countries of ISO 3166-1 and Kosovo", () => {
        expect(COUNTRIES).toHaveLength(250);
        expect(new Set(COUNTRIES.map((country) => country.alpha3)).size).toBe(
            250,
        );
    });
});
