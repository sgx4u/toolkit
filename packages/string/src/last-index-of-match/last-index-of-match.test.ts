import { describe, expect, it } from "vitest";
import { lastIndexOfMatch } from "./last-index-of-match.js";

describe("lastIndexOfMatch", () => {
    it("returns the last index", () => {
        expect(lastIndexOfMatch({ text: "ababa", search: "ba" })).toBe(3);
        expect(lastIndexOfMatch({ text: "ababa", search: "z" })).toBe(-1);
        expect(lastIndexOfMatch({ text: "hello", search: "" })).toBe(5);
        expect(
            lastIndexOfMatch({ text: "hello", search: "l", fromIndex: -1 }),
        ).toBe(-1);
        expect(
            lastIndexOfMatch({ text: "hello", search: "h", fromIndex: -1 }),
        ).toBe(0);
        expect(
            lastIndexOfMatch({ text: "hello", search: "", fromIndex: 2 }),
        ).toBe(2);
    });

    it.each([
        { text: "", search: "ba", expected: -1 },
        { text: "👨‍👩‍👧", search: "ba", expected: -1 },
        { text: "e\u0301", search: "ba", expected: -1 },
        { text: "مرحبا", search: "ba", expected: -1 },
        { text: "你好", search: "ba", expected: -1 },
        { text: "a\r\nb", search: "\r\n", expected: 1 },
    ])("returns $expected for $text", ({ text, search, expected }) => {
        expect(lastIndexOfMatch({ text, search })).toBe(expected);
    });

    it("clamps fromIndex and counts units", () => {
        expect(
            lastIndexOfMatch({
                text: "ababa",
                search: "ba",
                fromIndex: Number.NaN,
            }),
        ).toBe(-1);
        expect(
            lastIndexOfMatch({
                text: "e\u0301a e\u0301",
                search: "e\u0301",
                unit: "codePoint",
            }),
        ).toBe(4);
        expect(
            lastIndexOfMatch({
                text: "😀a😀",
                search: "😀",
                unit: "codeUnit",
            }),
        ).toBe(3);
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
                lastIndexOfMatch({ text, search, locale, ignoreCase: true }),
            ).toBe(expected);
        },
    );

    it("ignores a malformed locale", () => {
        expect(
            lastIndexOfMatch({
                text: "Hello",
                search: "L",
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(3);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "ababa", search: "ba" });
        expect(lastIndexOfMatch(input)).toBe(3);
        expect(input).toEqual({ text: "ababa", search: "ba" });
    });

    it("finishes a long scan quickly", () => {
        const text = `b${"a".repeat(100_000)}`;
        const started = Date.now();
        expect(lastIndexOfMatch({ text, search: "b" })).toBe(0);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("finds a carriage return or a line feed inside a Windows line end", () => {
        expect(lastIndexOfMatch({ text: "a\r\nb\r\n", search: "\n" })).toBe(3);
        expect(lastIndexOfMatch({ text: "a\r\nb\r\n", search: "\r" })).toBe(3);
        expect(
            lastIndexOfMatch({
                text: "a\r\nb\r\n",
                search: "\n",
                fromIndex: 2,
            }),
        ).toBe(1);
        expect(
            lastIndexOfMatch({
                text: "a\r\nb\r\n",
                search: "\n",
                fromIndex: 1,
            }),
        ).toBe(1);
        expect(
            lastIndexOfMatch({
                text: "a\r\nb\r\n",
                search: "\n",
                fromIndex: 0,
            }),
        ).toBe(-1);
        expect(lastIndexOfMatch({ text: "a\r\nb", search: "b" })).toBe(2);
    });

    it("tells upper from lower case by default", () => {
        expect(lastIndexOfMatch({ text: "aA", search: "a" })).toBe(0);
    });
});
