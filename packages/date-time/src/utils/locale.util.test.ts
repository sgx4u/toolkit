import { describe, expect, it } from "vitest";
import { isUsableLocale, readNumericDateFormat } from "./locale.util.js";

describe("isUsableLocale", () => {
    it("accepts an omitted locale, a tag, and a list of tags", () => {
        expect(isUsableLocale(undefined)).toBe(true);
        expect(isUsableLocale("en-US")).toBe(true);
        expect(isUsableLocale(["de", "en"])).toBe(true);
    });

    it("refuses text that is not a tag, and an empty string or list", () => {
        expect(isUsableLocale("not a locale")).toBe(false);
        expect(isUsableLocale("")).toBe(false);
        expect(isUsableLocale([])).toBe(false);
        expect(isUsableLocale(["en", "not a locale"])).toBe(false);
    });
});

describe("readNumericDateFormat", () => {
    it("reads the parts of a usable locale", () => {
        const format = readNumericDateFormat("en-US");

        expect(format?.parts.some((part) => part.type === "year")).toBe(true);
    });

    it("returns undefined for an unusable locale", () => {
        expect(readNumericDateFormat("not a locale")).toBeUndefined();
    });
});
