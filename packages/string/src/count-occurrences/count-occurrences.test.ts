import { describe, expect, it } from "vitest";
import { countOccurrences } from "./count-occurrences.js";

describe("countOccurrences", () => {
    it("counts with and without overlap", () => {
        expect(countOccurrences({ text: "aaa", search: "aa" })).toBe(1);
        expect(
            countOccurrences({ text: "aaa", search: "aa", overlap: true }),
        ).toBe(2);
        expect(countOccurrences({ text: "aaa", search: "" })).toBe(0);
        expect(countOccurrences({ text: "aaaa", search: "aa" })).toBe(2);
        expect(
            countOccurrences({ text: "aaaa", search: "aa", overlap: true }),
        ).toBe(3);
        expect(countOccurrences({ text: "a", search: "aa" })).toBe(0);
    });

    it.each([
        { text: "", search: "aa", expected: 0 },
        { text: "👨‍👩‍👧", search: "aa", expected: 0 },
        { text: "e\u0301", search: "aa", expected: 0 },
        { text: "مرحبا", search: "aa", expected: 0 },
        { text: "你好", search: "aa", expected: 0 },
    ])("returns $expected for $text", ({ text, search, expected }) => {
        expect(countOccurrences({ text, search, overlap: true })).toBe(
            expected,
        );
    });

    it("skips a match inside a grapheme", () => {
        expect(
            countOccurrences({ text: "e\u0301 e e\u0301", search: "e" }),
        ).toBe(1);
        expect(countOccurrences({ text: "\u00e9\r\n\r\n", search: "\n" })).toBe(
            2,
        );
    });

    it("ignores case and a malformed locale", () => {
        expect(
            countOccurrences({
                text: "AaA",
                search: "a",
                ignoreCase: true,
            }),
        ).toBe(3);
        expect(
            countOccurrences({
                text: "I",
                search: "ı",
                ignoreCase: true,
                locale: "tr",
            }),
        ).toBe(1);
        expect(
            countOccurrences({
                text: "Hello",
                search: "L",
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(2);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "aaa", search: "aa" });
        expect(countOccurrences(input)).toBe(1);
        expect(input).toEqual({ text: "aaa", search: "aa" });
    });

    it("finishes a long scan quickly", () => {
        const text = "ab".repeat(50_000);
        const started = Date.now();
        expect(countOccurrences({ text, search: "ab" })).toBe(50_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("tells upper from lower case by default", () => {
        expect(countOccurrences({ text: "aA", search: "a" })).toBe(1);
    });
});
