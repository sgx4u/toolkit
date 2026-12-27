import { describe, expect, it } from "vitest";
import { isCurrencyCode } from "./is-currency-code.js";

describe("isCurrencyCode", () => {
    it("accepts current ISO 4217 codes in either case", () => {
        expect(isCurrencyCode("USD")).toBe(true);
        expect(isCurrencyCode("eur")).toBe(true);
        expect(isCurrencyCode("XAU")).toBe(true);
        expect(isCurrencyCode("XXX")).toBe(true);
        expect(isCurrencyCode("XTS")).toBe(true);
        expect(isCurrencyCode("ZWG")).toBe(true);
        expect(isCurrencyCode("SVC")).toBe(true);
    });

    it("rejects withdrawn, unofficial and empty codes", () => {
        expect(isCurrencyCode("DEM")).toBe(false);
        expect(isCurrencyCode("BGN")).toBe(false);
        expect(isCurrencyCode("CNH")).toBe(false);
        expect(isCurrencyCode("US")).toBe(false);
        expect(isCurrencyCode("840")).toBe(false);
        expect(isCurrencyCode("")).toBe(false);
    });
});
