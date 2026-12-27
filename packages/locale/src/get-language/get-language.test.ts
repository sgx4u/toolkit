import { describe, expect, it } from "vitest";
import { LANGUAGES } from "../data/languages.data.js";
import { getLanguage } from "./get-language.js";

describe("getLanguage", () => {
    it("reads every code in any case", () => {
        for (const code of ["de", "DE", "deu", "ger"]) {
            expect(getLanguage(code)).toEqual({
                code: "de",
                alpha3: "deu",
                bibliographicCode: "ger",
                name: "German",
                nativeName: "Deutsch",
                direction: "ltr",
            });
        }
    });

    it("knows the direction", () => {
        for (const code of ["ar", "he", "fa", "ur", "yi"]) {
            expect(getLanguage(code)?.direction).toBe("rtl");
        }
    });

    it("returns undefined for other text", () => {
        for (const code of ["", "zz", "en-US", "fil", "english"]) {
            expect(getLanguage(code)).toBeUndefined();
        }
    });

    it("holds each language of ISO 639-1 with a native name", () => {
        expect(LANGUAGES).toHaveLength(183);
        expect(LANGUAGES.every((language) => language.nativeName !== "")).toBe(
            true,
        );
    });
});
