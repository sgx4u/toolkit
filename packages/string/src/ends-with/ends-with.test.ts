import { describe, expect, it } from "vitest";
import { endsWith } from "./ends-with.js";

describe("endsWith", () => {
    it("checks the suffix", () => {
        expect(endsWith({ text: "hello", search: "lo" })).toBe(true);
        expect(
            endsWith({ text: "hello", search: "LO", ignoreCase: true }),
        ).toBe(true);
        expect(endsWith({ text: "hello", search: "x" })).toBe(false);
        expect(endsWith({ text: "hello", search: "h", position: -1 })).toBe(
            false,
        );
        expect(endsWith({ text: "hello", search: "", position: -1 })).toBe(
            true,
        );
        expect(endsWith({ text: "hello", search: "hell", position: 4 })).toBe(
            true,
        );
        expect(endsWith({ text: "👨‍👩‍👧‍👦", search: "👦" })).toBe(false);
        expect(endsWith({ text: "hello", search: "" })).toBe(true);
    });

    it.each([
        { text: "", search: "lo", expected: false },
        { text: "👨‍👩‍👧", search: "lo", expected: false },
        { text: "e\u0301", search: "lo", expected: false },
        { text: "مرحبا", search: "lo", expected: false },
        { text: "你好", search: "lo", expected: false },
        { text: "a\r\nb", search: "b", expected: true },
        { text: "a\uD800", search: "\uD800", expected: true },
    ])("returns $expected for $text", ({ text, search, expected }) => {
        expect(endsWith({ text, search })).toBe(expected);
    });

    it.each([
        { position: 100, expected: true },
        { position: -5, expected: false },
        { position: 2 ** 60, expected: true },
        { position: Number.NaN, expected: false },
        { position: 3.9, expected: true },
    ])("handles position $position as $expected", ({ position, expected }) => {
        expect(endsWith({ text: "abc", search: "c", position })).toBe(expected);
    });

    it("counts in each unit", () => {
        expect(
            endsWith({ text: "ae\u0301", search: "\u0301", unit: "codePoint" }),
        ).toBe(true);
        expect(
            endsWith({ text: "😀", search: "\uDE00", unit: "codeUnit" }),
        ).toBe(true);
    });

    it.each([
        { text: "ΟΔΟΣ", search: "οδος", locale: "el", expected: true },
        { text: "I", search: "ı", locale: "tr", expected: true },
        { text: "I", search: "ı", locale: "en", expected: false },
        { text: "Ì", search: "ì", locale: "lt", expected: true },
        { text: "İ", search: "İ", locale: "en", expected: true },
        { text: "ADMIN", search: "admin\0", locale: "en", expected: false },
        { text: "É", search: "e", locale: "en", expected: false },
    ])(
        "returns $expected for $search in $text with locale $locale",
        ({ text, search, locale, expected }) => {
            expect(endsWith({ text, search, locale, ignoreCase: true })).toBe(
                expected,
            );
        },
    );

    it("ignores a malformed locale", () => {
        expect(
            endsWith({
                text: "Hello",
                search: "LO",
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(true);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", search: "lo" });
        expect(endsWith(input)).toBe(true);
        expect(input).toEqual({ text: "hello", search: "lo" });
    });

    it("finishes a long scan quickly", () => {
        const text = `b${"a".repeat(100_000)}`;
        const started = Date.now();
        expect(endsWith({ text, search: "a".repeat(50_000) })).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("finds a carriage return or a line feed inside a Windows line end", () => {
        expect(endsWith({ text: "a\r\n", search: "\n" })).toBe(true);
        expect(endsWith({ text: "a\r\n", search: "\r" })).toBe(false);
        expect(endsWith({ text: "a\r\n", search: "\r\n" })).toBe(true);
        expect(endsWith({ text: "a\r\nb", search: "\nb" })).toBe(true);
        expect(endsWith({ text: "a\r\nb", search: "\n", position: 2 })).toBe(
            true,
        );
        expect(endsWith({ text: "a\r\nb", search: "a", position: 1 })).toBe(
            true,
        );
    });

    it("tells upper from lower case by default", () => {
        expect(endsWith({ text: "hello", search: "LO" })).toBe(false);
    });
});
