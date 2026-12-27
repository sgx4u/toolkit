import { describe, expect, it } from "vitest";
import { includes } from "./includes.js";

describe("includes", () => {
    it("searches", () => {
        expect(includes({ text: "hello", search: "ell" })).toBe(true);
        expect(
            includes({ text: "hello", search: "ELL", ignoreCase: true }),
        ).toBe(true);
        expect(includes({ text: "hello", search: "x" })).toBe(false);
        expect(includes({ text: "hello", search: "" })).toBe(true);
    });

    it.each([
        { text: "", search: "ell", expected: false },
        { text: "👨‍👩‍👧", search: "ell", expected: false },
        { text: "e\u0301", search: "ell", expected: false },
        { text: "مرحبا", search: "ell", expected: false },
        { text: "你好", search: "ell", expected: false },
        { text: "a\r\nb", search: "\nb", expected: true },
        { text: "\uD800x", search: "\uD800", expected: true },
    ])("returns $expected for $text", ({ text, search, expected }) => {
        expect(includes({ text, search })).toBe(expected);
    });

    it("folds case with a locale list and keeps case without a locale", () => {
        expect(
            includes({
                text: "A",
                search: "a",
                ignoreCase: true,
                locale: ["tr-TR"],
            }),
        ).toBe(true);
        expect(includes({ text: "A", search: "a", ignoreCase: false })).toBe(
            false,
        );
        expect(
            includes({
                text: "I",
                search: "ı",
                ignoreCase: true,
                locale: "tr-TR",
            }),
        ).toBe(true);
        expect(
            includes({
                text: "I",
                search: "ı",
                ignoreCase: true,
                locale: "en",
            }),
        ).toBe(false);
    });

    it("skips a match inside a grapheme", () => {
        expect(includes({ text: "e\u0301", search: "e" })).toBe(false);
        expect(includes({ text: "e\u0301", search: "\u0301" })).toBe(false);
        expect(includes({ text: "ae\u0301", search: "ae\u0301" })).toBe(true);
        expect(includes({ text: "\u00e9\r\nb", search: "\nb" })).toBe(true);
    });

    it("ignores a malformed locale", () => {
        expect(
            includes({
                text: "Hello",
                search: "ELL",
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(true);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", search: "ell" });
        expect(includes(input)).toBe(true);
        expect(input).toEqual({ text: "hello", search: "ell" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}b`;
        const started = Date.now();
        expect(includes({ text, search: "b" })).toBe(true);
        expect(includes({ text, search: "c" })).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("tells upper from lower case by default", () => {
        expect(includes({ text: "hello", search: "ELL" })).toBe(false);
    });
});
