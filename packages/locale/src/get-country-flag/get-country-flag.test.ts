import { describe, expect, it } from "vitest";
import { getCountryFlag } from "./get-country-flag.js";

describe("getCountryFlag", () => {
    it("builds the flag from two letters", () => {
        expect(getCountryFlag("IN")).toBe("🇮🇳");
        expect(getCountryFlag("us")).toBe("🇺🇸");
    });

    it("returns undefined for other text", () => {
        for (const code of ["", "I", "IND", "1N", "ſſ"]) {
            expect(getCountryFlag(code)).toBeUndefined();
        }
    });
});
