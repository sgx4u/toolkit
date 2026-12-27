import { describe, expect, it } from "vitest";
import { getCountryName } from "./get-country-name.js";

describe("getCountryName", () => {
    it("gives the English name without a locale", () => {
        expect(getCountryName("DE")).toBe("Germany");
        expect(getCountryName({ country: "de" })).toBe("Germany");
    });

    it("gives the name in a locale", () => {
        expect(getCountryName({ country: "DE", locale: "fr" })).toBe(
            "Allemagne",
        );
    });

    it("falls back to English for a locale without names", () => {
        expect(getCountryName({ country: "DE", locale: "zz" })).toBe("Germany");
    });

    it("returns undefined for an unknown code", () => {
        expect(getCountryName("ZZ")).toBeUndefined();
        expect(getCountryName({ country: "", locale: "fr" })).toBeUndefined();
    });

    it("rejects a malformed locale", () => {
        expect(() => getCountryName({ country: "DE", locale: "!" })).toThrow(
            'getCountryName: locale must be a BCP 47 language tag, received "!"',
        );
    });

    it("rejects a malformed locale for an unknown code too", () => {
        expect(() => getCountryName({ country: "ZZ", locale: "!!" })).toThrow(
            RangeError,
        );
    });
});
