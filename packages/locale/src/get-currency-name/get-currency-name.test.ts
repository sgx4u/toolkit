import { describe, expect, it } from "vitest";
import { getCurrencyName } from "./get-currency-name.js";

describe("getCurrencyName", () => {
    it("gives the English name without a locale", () => {
        expect(getCurrencyName("JPY")).toBe("Yen");
        expect(getCurrencyName({ currency: "jpy" })).toBe("Yen");
    });

    it("gives the name in a locale", () => {
        expect(getCurrencyName({ currency: "JPY", locale: "fr" })).toBe(
            "yen japonais",
        );
    });

    it("falls back to English for a locale without names", () => {
        expect(getCurrencyName({ currency: "JPY", locale: "zz" })).toBe("Yen");
    });

    it("returns undefined for an unknown code", () => {
        expect(getCurrencyName("ZZZ")).toBeUndefined();
        expect(getCurrencyName({ currency: "", locale: "fr" })).toBeUndefined();
    });

    it("rejects a malformed locale", () => {
        expect(() => getCurrencyName({ currency: "JPY", locale: "!" })).toThrow(
            'getCurrencyName: locale must be a BCP 47 language tag, received "!"',
        );
    });

    it("rejects a malformed locale for an unknown code too", () => {
        expect(() =>
            getCurrencyName({ currency: "ZZZ", locale: "!!" }),
        ).toThrow(RangeError);
    });
});
