import { describe, expect, it } from "vitest";
import { getBooleanWords } from "../get-boolean-words/get-boolean-words.js";
import { listBooleanLocales } from "../list-boolean-locales/list-boolean-locales.js";
import { parseBoolean } from "./parse-boolean.js";

describe("parseBoolean", () => {
    it("reads the language of a locale in any letter case", () => {
        expect(parseBoolean({ value: "Oui", locale: "FR" })).toBe(true);
        expect(parseBoolean({ value: "non", locale: "Fr-ca" })).toBe(false);
    });

    it("returns a boolean as it is", () => {
        expect(parseBoolean(true)).toBe(true);
        expect(parseBoolean(false)).toBe(false);
        expect(parseBoolean({ value: false })).toBe(false);
    });

    it("reads 1 as true and 0 as false, and no other number", () => {
        expect(parseBoolean(1)).toBe(true);
        expect(parseBoolean(0)).toBe(false);
        expect(parseBoolean(2)).toBeUndefined();
        expect(parseBoolean(-1)).toBeUndefined();
        expect(parseBoolean(Number.NaN)).toBeUndefined();
        expect(parseBoolean({ value: 1 })).toBe(true);
    });

    it.each(["true", "t", "yes", "y", "on", "1", "enable", "enabled"])(
        "reads the English word %s as true",
        (word) => {
            expect(parseBoolean(word)).toBe(true);
        },
    );

    it.each(["false", "f", "no", "n", "off", "0", "disable", "disabled"])(
        "reads the English word %s as false",
        (word) => {
            expect(parseBoolean(word)).toBe(false);
        },
    );

    it("reads English words in any case with spaces around them", () => {
        expect(parseBoolean("true")).toBe(true);
        expect(parseBoolean("  YES ")).toBe(true);
        expect(parseBoolean("On")).toBe(true);
        expect(parseBoolean("1")).toBe(true);
        expect(parseBoolean(" False\n")).toBe(false);
        expect(parseBoolean("NO")).toBe(false);
        expect(parseBoolean("0")).toBe(false);
    });

    it("adds the words of a locale", () => {
        expect(parseBoolean({ value: "Oui", locale: "fr" })).toBe(true);
        expect(parseBoolean({ value: " non ", locale: "fr" })).toBe(false);
        expect(parseBoolean({ value: "हाँ", locale: "hi-IN" })).toBe(true);
        expect(parseBoolean({ value: "नहीं", locale: "hi-IN" })).toBe(false);
        expect(parseBoolean({ value: "yes", locale: "fr" })).toBe(true);
    });

    it.each(listBooleanLocales())("reads every listed word of %s", (locale) => {
        const { truthy, falsy } = getBooleanWords(locale);

        for (const value of truthy) {
            expect(parseBoolean({ value, locale }), value).toBe(true);
        }
        for (const value of falsy) {
            expect(parseBoolean({ value, locale }), value).toBe(false);
        }
    });

    it("does not read locale words without that locale", () => {
        expect(parseBoolean("oui")).toBeUndefined();
        expect(parseBoolean({ value: "oui", locale: "de" })).toBeUndefined();
    });

    it("adds no words for an unknown locale and keeps the English words", () => {
        expect(parseBoolean({ value: "oui", locale: "xx" })).toBeUndefined();
        expect(parseBoolean({ value: "yes", locale: "xx" })).toBe(true);
        expect(parseBoolean({ value: "off", locale: "xx" })).toBe(false);
    });

    it("reads custom words on each side after trim and lower case", () => {
        expect(parseBoolean({ value: "OUI", truthyWords: [" Oui "] })).toBe(
            true,
        );
        expect(parseBoolean({ value: " Nope", falsyWords: ["NOPE"] })).toBe(
            false,
        );
        expect(parseBoolean({ value: "ok" })).toBeUndefined();
    });

    it("returns true for a word on both sides", () => {
        expect(
            parseBoolean({
                value: "maybe",
                truthyWords: ["maybe"],
                falsyWords: ["maybe"],
            }),
        ).toBe(true);
        expect(parseBoolean({ value: "no", truthyWords: ["no"] })).toBe(true);
    });

    it("returns undefined for a value it does not recognise", () => {
        expect(parseBoolean(null)).toBeUndefined();
        expect(parseBoolean(undefined)).toBeUndefined();
        expect(parseBoolean("")).toBeUndefined();
        expect(parseBoolean("   ")).toBeUndefined();
        expect(parseBoolean("maybe")).toBeUndefined();
        expect(parseBoolean(2)).toBeUndefined();
        expect(parseBoolean([])).toBeUndefined();
        expect(parseBoolean({})).toBeUndefined();
        expect(parseBoolean(1n)).toBeUndefined();
        expect(parseBoolean({ value: null })).toBeUndefined();
    });

    it("returns the fallback for a value it does not recognise", () => {
        expect(parseBoolean({ value: "maybe", fallback: true })).toBe(true);
        expect(parseBoolean({ value: null, fallback: false })).toBe(false);
        expect(parseBoolean({ value: 2, fallback: true })).toBe(true);
        expect(parseBoolean({ value: "", fallback: false })).toBe(false);
    });

    it("ignores the fallback for a recognised value", () => {
        expect(parseBoolean({ value: "yes", fallback: false })).toBe(true);
        expect(parseBoolean({ value: 0, fallback: true })).toBe(false);
        expect(parseBoolean({ value: true, fallback: false })).toBe(true);
    });

    it("returns a boolean when a fallback is given", () => {
        const result: boolean = parseBoolean({
            value: "maybe",
            fallback: true,
        });

        expect(result).toBe(true);
    });

    it("does not change frozen word lists or a frozen arguments object", () => {
        const truthyWords = Object.freeze([" Oui "]);
        const falsyWords = Object.freeze(["Nope"]);
        const input = Object.freeze({
            value: "NOPE",
            locale: "fr",
            truthyWords,
            falsyWords,
            fallback: true,
        });

        expect(parseBoolean(input)).toBe(false);
        expect(truthyWords).toEqual([" Oui "]);
        expect(falsyWords).toEqual(["Nope"]);
        expect(input).toEqual({
            value: "NOPE",
            locale: "fr",
            truthyWords: [" Oui "],
            falsyWords: ["Nope"],
            fallback: true,
        });
    });

    it.each([
        ["bg", "да", "не"],
        ["fa", "بله", "خیر"],
        ["hr", "da", "ne"],
        ["kn", "ಹೌದು", "ಇಲ್ಲ"],
        ["ml", "അതെ", "അല്ല"],
        ["ms", "ya", "tidak"],
        ["sk", "áno", "nie"],
    ])("reads yes and no in %s", (locale, yes, no) => {
        expect(parseBoolean({ value: yes, locale })).toBe(true);
        expect(parseBoolean({ value: no, locale })).toBe(false);
    });

    it("reads an object given as value as unknown data", () => {
        const value = { value: "yes", truthyWords: 1, fallback: "no" };

        expect(parseBoolean({ value })).toBeUndefined();
    });

    it.each([
        ["होय", "mr", true],
        ["ના", "gu", false],
        ["ไม่ใช่", "th", false],
    ])("reads the second word %s of %s", (value, locale, expected) => {
        expect(parseBoolean({ value, locale })).toBe(expected);
    });

    it("takes null as no locale", () => {
        const locale = new URLSearchParams("debug=yes").get("lang");

        expect(parseBoolean({ value: "yes", locale })).toBe(true);
    });

    it("rejects a wrong option in the types and takes any other value", () => {
        const words = ["ok"] as string[] | null;
        // Never called: only the types matter.
        const calls = (row: unknown): unknown[] => [
            // @ts-expect-error -- the words may be null
            parseBoolean({ value: "ok", truthyWords: words }),
            // @ts-expect-error -- words are a list
            parseBoolean({ value: "ok", falsyWords: "ok" }),
            // @ts-expect-error -- a fallback is a boolean
            parseBoolean({ value: "ok", fallback: "false" }),
            // @ts-expect-error -- a misspelled option
            parseBoolean({ value: "ok", fallBack: false }),
            parseBoolean(row),
            parseBoolean(JSON.parse("1")),
            parseBoolean([row]),
            parseBoolean({ value: row, fallback: false }),
        ];
        expect(calls).toBeTypeOf("function");
        expect(["yes", "no", null].map((item) => parseBoolean(item))).toEqual([
            true,
            false,
            undefined,
        ]);
    });
});
