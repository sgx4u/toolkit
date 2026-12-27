import { describe, expect, it } from "vitest";
import { readLanguage, readLocale } from "./locale.util.js";

describe("readLocale", () => {
    it("reads a tag and refuses a malformed one", () => {
        expect(readLocale("tr")).toEqual(["tr"]);
        expect(readLocale("en_US")).toEqual(["en"]);
        expect(readLocale([])).toEqual(["en"]);
        expect(readLocale(undefined)).toEqual(["en"]);
    });
});

describe("readLanguage", () => {
    it("reads the first tag without its script and region", () => {
        expect(readLanguage("az-Latn-AZ")).toBe("az");
        expect(readLanguage(["fr-CA", "en"])).toBe("fr");
    });

    it("reads an omitted, empty or malformed locale as English", () => {
        expect(readLanguage(undefined)).toBe("en");
        expect(readLanguage([])).toBe("en");
        expect(readLanguage("tr_TR")).toBe("en");
    });
});
