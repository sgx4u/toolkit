import { describe, expect, it } from "vitest";
import { indexOfMatch } from "./index-of-match.js";

describe("indexOfMatch", () => {
    it("returns the unit index or -1", () => {
        expect(indexOfMatch({ text: "hello", search: "ll" })).toBe(2);
        expect(indexOfMatch({ text: "hello", search: "x" })).toBe(-1);
        expect(
            indexOfMatch({ text: "hello", search: "LL", ignoreCase: true }),
        ).toBe(2);
        expect(indexOfMatch({ text: "hello", search: "" })).toBe(0);
        expect(indexOfMatch({ text: "hello", search: "", fromIndex: 9 })).toBe(
            5,
        );
        expect(indexOfMatch({ text: "a👨‍👩‍👧‍👦b", search: "👨‍👩‍👧‍👦" })).toBe(1);
        expect(
            indexOfMatch({ text: "abcabc", search: "c", fromIndex: 3 }),
        ).toBe(5);
    });

    it.each([
        { text: "", search: "ll", expected: -1 },
        { text: "👨‍👩‍👧", search: "ll", expected: -1 },
        { text: "e\u0301", search: "ll", expected: -1 },
        { text: "مرحبا", search: "ll", expected: -1 },
        { text: "你好", search: "ll", expected: -1 },
        { text: "a\r\nb", search: "\r\n", expected: 1 },
        { text: "\uD800a", search: "a", expected: 1 },
    ])("returns $expected for $text", ({ text, search, expected }) => {
        expect(indexOfMatch({ text, search })).toBe(expected);
    });

    it("clamps fromIndex", () => {
        expect(
            indexOfMatch({ text: "abcabc", search: "a", fromIndex: -1 }),
        ).toBe(0);
        expect(
            indexOfMatch({
                text: "abcabc",
                search: "a",
                fromIndex: Number.NaN,
            }),
        ).toBe(0);
        expect(
            indexOfMatch({ text: "abcabc", search: "c", fromIndex: 2.9 }),
        ).toBe(2);
    });

    it("counts in each unit", () => {
        expect(
            indexOfMatch({
                text: "e\u0301a",
                search: "a",
                unit: "codePoint",
            }),
        ).toBe(2);
        expect(
            indexOfMatch({ text: "😀a", search: "a", unit: "codeUnit" }),
        ).toBe(2);
    });

    it.each([
        { text: "ΟΔΟΣ", search: "οδος", locale: "el", expected: 0 },
        { text: "I", search: "ı", locale: "tr", expected: 0 },
        { text: "I", search: "ı", locale: "en", expected: -1 },
        { text: "Ì", search: "ì", locale: "lt", expected: 0 },
        { text: "İ", search: "İ", locale: "en", expected: 0 },
        { text: "ADMIN", search: "admin\0", locale: "en", expected: -1 },
        { text: "É", search: "e", locale: "en", expected: -1 },
    ])(
        "returns $expected for $search in $text with locale $locale",
        ({ text, search, locale, expected }) => {
            expect(
                indexOfMatch({ text, search, locale, ignoreCase: true }),
            ).toBe(expected);
        },
    );

    it("ignores a malformed locale", () => {
        expect(
            indexOfMatch({
                text: "Hello",
                search: "ELL",
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(1);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", search: "ll" });
        expect(indexOfMatch(input)).toBe(2);
        expect(input).toEqual({ text: "hello", search: "ll" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}b`;
        const started = Date.now();
        expect(indexOfMatch({ text, search: "b" })).toBe(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("finds a carriage return or a line feed inside a Windows line end", () => {
        expect(indexOfMatch({ text: "a\r\nb", search: "\n" })).toBe(1);
        expect(indexOfMatch({ text: "a\r\nb", search: "\r" })).toBe(1);
        expect(indexOfMatch({ text: "a\r\nb", search: "\r\n" })).toBe(1);
        expect(indexOfMatch({ text: "a\r\nb", search: "b" })).toBe(2);
        expect(indexOfMatch({ text: "a\r\nb", search: "\nb" })).toBe(1);
        expect(
            indexOfMatch({ text: "a\r\nb\r\nc", search: "\n", fromIndex: 2 }),
        ).toBe(3);
        expect(
            indexOfMatch({ text: "a\r\nb", search: "\n", unit: "codeUnit" }),
        ).toBe(2);
    });

    it("tells upper from lower case by default", () => {
        expect(indexOfMatch({ text: "Aa", search: "a" })).toBe(1);
    });
});
