import { describe, expect, it } from "vitest";
import { getCurrencySymbol } from "./get-currency-symbol.js";

describe("getCurrencySymbol", () => {
    it("reads the symbol", () => {
        expect(getCurrencySymbol("INR")).toBe("₹");
        expect(getCurrencySymbol("eur")).toBe("€");
        expect(getCurrencySymbol({ currency: "USD", locale: "en-CA" })).toBe(
            "US$",
        );
        expect(
            getCurrencySymbol({
                currency: "USD",
                locale: "en-CA",
                narrow: true,
            }),
        ).toBe("$");
        expect(getCurrencySymbol("XYZ")).toBe("XYZ");
        expect(getCurrencySymbol("xyz")).toBe("XYZ");
    });

    it("has no answer for a bad code or locale", () => {
        expect(getCurrencySymbol("")).toBeUndefined();
        expect(getCurrencySymbol("US")).toBeUndefined();
        expect(
            getCurrencySymbol({ currency: "USD", locale: "en_US" }),
        ).toBeUndefined();
    });
});
