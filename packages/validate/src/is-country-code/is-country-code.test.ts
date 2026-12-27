import { describe, expect, it } from "vitest";
import { isCountryCode } from "./is-country-code.js";
import type { CountryCodeFormatType } from "./is-country-code.type.js";

describe("isCountryCode", () => {
    it("accepts assigned alpha-2 and alpha-3 codes", () => {
        expect(isCountryCode("US")).toBe(true);
        expect(isCountryCode("usa")).toBe(true);
        expect(isCountryCode("GB")).toBe(true);
        expect(isCountryCode("GBR")).toBe(true);
        expect(isCountryCode({ text: "US", format: "alpha-2" })).toBe(true);
        expect(isCountryCode({ text: "USA", format: "alpha-3" })).toBe(true);
        expect(isCountryCode({ text: "US", format: "either" })).toBe(true);
    });

    it("keeps alpha-2 and alpha-3 apart when asked", () => {
        expect(isCountryCode({ text: "US", format: "alpha-3" })).toBe(false);
        expect(isCountryCode({ text: "USA", format: "alpha-2" })).toBe(false);
    });

    it("rejects withdrawn, user-assigned and unknown codes", () => {
        expect(isCountryCode("XK")).toBe(false);
        expect(isCountryCode("XKK")).toBe(false);
        expect(isCountryCode("SU")).toBe(false);
        expect(isCountryCode("EU")).toBe(false);
        expect(isCountryCode("UK")).toBe(false);
        expect(isCountryCode("")).toBe(false);
        expect(
            isCountryCode({
                text: "US",
                format: "numeric" as CountryCodeFormatType,
            }),
        ).toBe(false);
    });

    it("accepts Kosovo only when asked", () => {
        const allowKosovo = true;
        expect(isCountryCode({ text: "xk", allowKosovo })).toBe(true);
        expect(isCountryCode({ text: "XKX", allowKosovo })).toBe(true);
        expect(
            isCountryCode({ text: "XK", format: "alpha-3", allowKosovo }),
        ).toBe(false);
        expect(
            isCountryCode({ text: "XKX", format: "alpha-2", allowKosovo }),
        ).toBe(false);
        expect(isCountryCode({ text: "ZZ", allowKosovo })).toBe(false);
        expect(isCountryCode({ text: "XK" })).toBe(false);
    });
});
