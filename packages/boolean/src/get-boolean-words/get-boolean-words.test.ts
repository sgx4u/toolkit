import { describe, expect, it } from "vitest";
import {
    englishFalsyWords,
    englishTruthyWords,
} from "../constants/english-words.constants.js";
import { getBooleanWords } from "./get-boolean-words.js";

describe("getBooleanWords", () => {
    it("reads the language of a locale in any letter case", () => {
        expect(getBooleanWords("FR")).toEqual(getBooleanWords("fr"));
        expect(getBooleanWords("Hi-in").truthy).toContain("हाँ");
    });

    it("returns the English words when there is no locale", () => {
        expect(getBooleanWords()).toEqual({
            truthy: [...englishTruthyWords],
            falsy: [...englishFalsyWords],
        });
    });

    it("takes null as no locale", () => {
        expect(getBooleanWords(null)).toEqual(getBooleanWords());
    });

    it("adds the words of a language after the English words", () => {
        expect(getBooleanWords("fr")).toEqual({
            truthy: [...englishTruthyWords, "oui"],
            falsy: [...englishFalsyWords, "non"],
        });
    });

    it("reads only the language part of a longer tag", () => {
        expect(getBooleanWords("hi-IN")).toEqual({
            truthy: [...englishTruthyWords, "हाँ", "हां", "जी"],
            falsy: [...englishFalsyWords, "नहीं", "ना"],
        });
    });

    it("does not list a word twice", () => {
        for (const locale of ["es", "it"]) {
            const { falsy } = getBooleanWords(locale);

            expect(falsy).toEqual([...englishFalsyWords]);
            expect(falsy.filter((word) => word === "no")).toHaveLength(1);
        }
    });

    it("returns the English words for an unknown language", () => {
        expect(getBooleanWords("xx")).toEqual({
            truthy: [...englishTruthyWords],
            falsy: [...englishFalsyWords],
        });
    });

    it("returns new arrays on every call", () => {
        const first = getBooleanWords("fr");
        first.truthy.push("changed");
        first.falsy.length = 0;

        expect(getBooleanWords("fr")).toEqual({
            truthy: [...englishTruthyWords, "oui"],
            falsy: [...englishFalsyWords, "non"],
        });
    });
});
