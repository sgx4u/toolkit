import { describe, expect, it } from "vitest";
import { localeWordsByLanguage } from "../data/locale-words.data.js";
import { listBooleanLocales } from "./list-boolean-locales.js";

describe("listBooleanLocales", () => {
    it("includes en, fr, hi, nb and no", () => {
        expect(listBooleanLocales()).toEqual(
            expect.arrayContaining(["en", "fr", "hi", "nb", "no"]),
        );
    });

    it("is sorted in ascending order", () => {
        const locales = listBooleanLocales();

        expect(locales).toEqual([...locales].sort());
    });

    it("has one entry per key of the table", () => {
        const locales = listBooleanLocales();

        expect(locales).toHaveLength(Object.keys(localeWordsByLanguage).length);
        expect(new Set(locales).size).toBe(locales.length);
    });

    it("returns a new array each call", () => {
        const first = listBooleanLocales();
        first.push("zz");
        first.length = 0;

        expect(listBooleanLocales()).toContain("en");
        expect(listBooleanLocales()).not.toContain("zz");
    });
});
