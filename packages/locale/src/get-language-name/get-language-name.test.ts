import { describe, expect, it } from "vitest";
import { getLanguageName } from "./get-language-name.js";

describe("getLanguageName", () => {
    it("gives the English name without a locale", () => {
        expect(getLanguageName("DE")).toBe("German");
        expect(getLanguageName({ language: "de" })).toBe("German");
    });

    it("gives the name in a locale", () => {
        expect(getLanguageName({ language: "DE", locale: "es" })).toBe(
            "alemán",
        );
    });

    it("falls back to English for a locale without names", () => {
        expect(getLanguageName({ language: "DE", locale: "zz" })).toBe(
            "German",
        );
    });

    it("returns undefined for an unknown code", () => {
        expect(getLanguageName("zz")).toBeUndefined();
        expect(getLanguageName({ language: "", locale: "fr" })).toBeUndefined();
    });

    it("rejects a malformed locale", () => {
        expect(() => getLanguageName({ language: "DE", locale: "!" })).toThrow(
            'getLanguageName: locale must be a BCP 47 language tag, received "!"',
        );
    });

    it("rejects a malformed locale for an unknown code too", () => {
        expect(() => getLanguageName({ language: "zz", locale: "!!" })).toThrow(
            RangeError,
        );
    });
});
