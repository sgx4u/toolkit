import { describe, expect, it } from "vitest";
import { getLanguageName } from "../get-language-name/get-language-name.js";
import { listLanguages } from "./list-languages.js";

describe("listLanguages", () => {
    it("sorts every language by English name", () => {
        const names = listLanguages().map((language) => language.name);
        expect(names).toHaveLength(183);
        expect(names).toEqual([...names].sort(new Intl.Collator("en").compare));
    });

    it("sorts by the names of a locale", () => {
        const codes = listLanguages({ locale: "de" }).map((item) => item.code);
        // Deutsch comes before Englisch, and German after English.
        expect(codes.indexOf("de")).toBeLessThan(codes.indexOf("en"));
    });

    it.each(["en", "de", "fr"])(
        "names no two languages alike in %s",
        (locale) => {
            const names = listLanguages().map((language) =>
                getLanguageName({ language: language.code, locale }),
            );
            expect(new Set(names).size).toBe(names.length);
        },
    );

    it("rejects a malformed locale", () => {
        expect(() => listLanguages({ locale: "!" })).toThrow(RangeError);
    });
});
