import { describe, expect, it } from "vitest";
import { includesAll } from "./includes-all.js";

describe("includesAll", () => {
    it("requires every search", () => {
        expect(includesAll({ text: "hello", searches: ["he", "lo"] })).toBe(
            true,
        );
        expect(includesAll({ text: "hello", searches: ["he", "x"] })).toBe(
            false,
        );
        expect(includesAll({ text: "hello", searches: [] })).toBe(true);
    });

    it.each([
        { text: "", searches: ["he", "lo"], expected: false },
        { text: "👨‍👩‍👧", searches: ["he", "lo"], expected: false },
        { text: "e\u0301", searches: ["he", "lo"], expected: false },
        { text: "مرحبا", searches: ["he", "lo"], expected: false },
        { text: "你好", searches: ["he", "lo"], expected: false },
    ])("returns $expected for $text", ({ text, searches, expected }) => {
        expect(includesAll({ text, searches })).toBe(expected);
    });

    it("folds the text with the search locale", () => {
        expect(
            includesAll({
                text: "ABC",
                searches: ["abc"],
                ignoreCase: true,
                locale: "en",
            }),
        ).toBe(true);
        expect(
            includesAll({
                text: "I",
                searches: ["ı", "I"],
                ignoreCase: true,
                locale: "tr-TR",
            }),
        ).toBe(true);
        expect(
            includesAll({
                text: "I",
                searches: ["ı"],
                ignoreCase: true,
                locale: "en",
            }),
        ).toBe(false);
    });

    it("skips a match inside a grapheme", () => {
        expect(includesAll({ text: "e\u0301x", searches: ["x", "e"] })).toBe(
            false,
        );
    });

    it("ignores a malformed locale", () => {
        expect(
            includesAll({
                text: "Hello",
                searches: ["HELLO"],
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(true);
    });

    it("does not change a frozen list or arguments object", () => {
        const searches = Object.freeze(["he", "lo"]);
        const input = Object.freeze({ text: "hello", searches });
        expect(includesAll(input)).toBe(true);
        expect(searches).toEqual(["he", "lo"]);
        expect(input).toEqual({ text: "hello", searches: ["he", "lo"] });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}b`;
        const started = Date.now();
        expect(includesAll({ text, searches: ["a", "b"] })).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("tells upper from lower case by default", () => {
        expect(includesAll({ text: "hello", searches: ["HE"] })).toBe(false);
    });
});
