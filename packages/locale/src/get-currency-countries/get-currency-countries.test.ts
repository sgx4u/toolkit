import { describe, expect, it } from "vitest";
import { getCurrencyCountries } from "./get-currency-countries.js";

const codes = (currency: string) =>
    getCurrencyCountries(currency).map((country) => country.alpha2);

describe("getCurrencyCountries", () => {
    it("lists the users of a currency by name", () => {
        expect(codes("CHF")).toEqual(["LI", "CH"]);
        expect(codes("978")).toEqual(
            expect.arrayContaining(["FR", "BG", "XK"]),
        );
        expect(codes("inr")).toContain("BT");
    });

    it("is empty for an unused or unknown currency", () => {
        expect(codes("XAU")).toEqual([]);
        expect(codes("ZZZ")).toEqual([]);
        expect(codes("")).toEqual([]);
    });
});
