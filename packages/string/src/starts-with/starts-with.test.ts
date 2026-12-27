import { describe, expect, it } from "vitest";
import { startsWith } from "./starts-with.js";

describe("startsWith", () => {
    it("checks the prefix", () => {
        expect(startsWith({ text: "hello", search: "he" })).toBe(true);
        expect(
            startsWith({ text: "hello", search: "HE", ignoreCase: true }),
        ).toBe(true);
        expect(startsWith({ text: "hello", search: "x" })).toBe(false);
        expect(startsWith({ text: "hello", search: "e", position: 1 })).toBe(
            true,
        );
        expect(startsWith({ text: "hello", search: "h", position: -1 })).toBe(
            true,
        );
        expect(startsWith({ text: "👨‍👩‍👧‍👦", search: "👨" })).toBe(false);
        expect(startsWith({ text: "hello", search: "" })).toBe(true);
    });

    it.each([
        { text: "", search: "he", expected: false },
        { text: "👨‍👩‍👧", search: "he", expected: false },
        { text: "e\u0301", search: "he", expected: false },
        { text: "مرحبا", search: "he", expected: false },
        { text: "你好", search: "he", expected: false },
        { text: "a\r\nb", search: "a", expected: true },
        { text: "\uD800a", search: "\uD800", expected: true },
    ])("returns $expected for $text", ({ text, search, expected }) => {
        expect(startsWith({ text, search })).toBe(expected);
    });

    it("clamps a position", () => {
        expect(startsWith({ text: "abc", search: "", position: 100 })).toBe(
            true,
        );
        expect(startsWith({ text: "abc", search: "c", position: 100 })).toBe(
            false,
        );
        expect(startsWith({ text: "hello", search: "l", position: 2.9 })).toBe(
            true,
        );
        expect(
            startsWith({ text: "hello", search: "h", position: Number.NaN }),
        ).toBe(true);
    });

    it("counts in each unit", () => {
        expect(
            startsWith({
                text: "e\u0301a",
                search: "e",
                unit: "codePoint",
            }),
        ).toBe(true);
        expect(
            startsWith({ text: "😀", search: "\uD83D", unit: "codeUnit" }),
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
            expect(startsWith({ text, search, locale, ignoreCase: true })).toBe(
                expected,
            );
        },
    );

    it("ignores a malformed locale", () => {
        expect(
            startsWith({
                text: "Hello",
                search: "he",
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(true);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", search: "he" });
        expect(startsWith(input)).toBe(true);
        expect(input).toEqual({ text: "hello", search: "he" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}b`;
        const started = Date.now();
        expect(startsWith({ text, search: "a".repeat(50_000) })).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("finds a carriage return or a line feed inside a Windows line end", () => {
        expect(startsWith({ text: "\r\nb", search: "\r" })).toBe(true);
        expect(startsWith({ text: "\r\nb", search: "\n" })).toBe(false);
        expect(startsWith({ text: "\r\nb", search: "\r\n" })).toBe(true);
        expect(startsWith({ text: "a\r\nb", search: "a\r" })).toBe(true);
        expect(startsWith({ text: "a\r\nb", search: "\r", position: 1 })).toBe(
            true,
        );
        expect(startsWith({ text: "a\r\nb", search: "b", position: 2 })).toBe(
            true,
        );
    });

    it("tells upper from lower case by default", () => {
        expect(startsWith({ text: "hello", search: "HE" })).toBe(false);
    });
});
