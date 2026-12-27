import { describe, expect, it } from "vitest";
import { readLocaleWords } from "./locale-words.util.js";

describe("readLocaleWords", () => {
    it("reads the words of a language", () => {
        expect(readLocaleWords("fr")).toEqual({
            truthy: ["oui"],
            falsy: ["non"],
        });
    });

    it("reads the language of a longer tag, in any letter case", () => {
        expect(readLocaleWords("fr-CA")?.truthy).toEqual(["oui"]);
        expect(readLocaleWords("HI-in")?.falsy).toEqual(["नहीं", "ना"]);
    });

    it("gives undefined for no locale and for an unknown language", () => {
        expect(readLocaleWords(undefined)).toBeUndefined();
        expect(readLocaleWords("xx")).toBeUndefined();
        expect(readLocaleWords("")).toBeUndefined();
    });
});
