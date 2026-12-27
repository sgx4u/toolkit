import { describe, expect, it } from "vitest";
import { isAlpha } from "./is-alpha.js";

describe("isAlpha", () => {
    it("matches every documented example", () => {
        expect(isAlpha("Héllo")).toBe(true);
        expect(isAlpha("")).toBe(false);
        expect(isAlpha({ text: "abc", locale: "ascii" })).toBe(true);
        expect(isAlpha({ text: "Привет", locale: "ru" })).toBe(true);
        expect(isAlpha({ text: "Hello", locale: "ru" })).toBe(false);
    });

    it("matches the ascii locale without case", () => {
        for (const locale of ["ASCII", "Ascii", "aScIi"]) {
            expect(isAlpha({ text: "abc", locale })).toBe(true);
            expect(isAlpha({ text: "ä", locale })).toBe(false);
        }
    });

    it("accepts letters in the requested script", () => {
        expect(isAlpha("Hello")).toBe(true);
        expect(isAlpha("abc1")).toBe(false);
        expect(isAlpha({ text: "こんにちは", locale: "ja-JP" })).toBe(true);
        expect(isAlpha({ text: "مرحبا", locale: "ar-SA" })).toBe(true);
        expect(isAlpha({ text: "नमस्ते", locale: "hi-IN" })).toBe(true);
        expect(isAlpha({ text: "สวัสดี", locale: "th-TH" })).toBe(true);
        expect(isAlpha({ text: "한글", locale: "ko" })).toBe(true);
        expect(isAlpha({ text: "汉字", locale: "ko" })).toBe(false);
        expect(isAlpha({ text: "汉字", locale: "zh" })).toBe(true);
        expect(isAlpha({ text: "漢字", locale: "ja" })).toBe(true);
        expect(isAlpha({ text: "한글", locale: "ja" })).toBe(false);
        expect(isAlpha({ text: "Ελλάδα", locale: "el" })).toBe(true);
        expect(isAlpha({ text: "שלום", locale: "he" })).toBe(true);
        expect(isAlpha({ text: "e\u0301", locale: "fr" })).toBe(true);
        expect(isAlpha("\u0301")).toBe(false);
        expect(isAlpha({ text: "α", locale: "zz" })).toBe(true);
        expect(isAlpha({ text: "İstanbul", locale: "tr" })).toBe(true);
        expect(isAlpha({ text: "コーヒー", locale: "ja" })).toBe(true);
        expect(isAlpha({ text: "hello", locale: "ja" })).toBe(false);
        expect(isAlpha({ text: "привет", locale: "en" })).toBe(false);
        expect(isAlpha({ text: "я", locale: "nb" })).toBe(false);
    });

    it("ignores a malformed locale and uses any-script letters", () => {
        expect(isAlpha({ text: "a", locale: "en_US" })).toBe(true);
        expect(isAlpha({ text: "Привет", locale: "en_US" })).toBe(true);
        expect(isAlpha({ text: "a", locale: "" })).toBe(true);
        expect(isAlpha({ text: "a", locale: "!" })).toBe(true);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isAlpha("")).toBe(false);
        expect(isAlpha("👨‍👩‍👧")).toBe(false);
        expect(isAlpha("e\u0301")).toBe(true);
        expect(isAlpha("مرحبا")).toBe(true);
        expect(isAlpha("你好")).toBe(true);
        expect(isAlpha("a\r\nb")).toBe(false);
        expect(isAlpha("\uD800")).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "Hello", locale: "en" });
        expect(isAlpha(input)).toBe(true);
        expect(input).toEqual({ text: "Hello", locale: "en" });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isAlpha(`${"a".repeat(100_000)}1`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("isAlpha and zero-width joiners", () => {
    it("allows a joiner after a letter", () => {
        expect(isAlpha("می\u200Cخواهم")).toBe(true);
        expect(isAlpha({ text: "क्\u200Dष", locale: "hi" })).toBe(true);
        expect(isAlpha("\u200C")).toBe(false);
        expect(isAlpha({ text: "a\u200Cb", locale: "ascii" })).toBe(false);
    });
});
