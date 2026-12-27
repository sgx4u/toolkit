import { describe, expect, it } from "vitest";
import { countWords } from "./count-words.js";

describe("countWords", () => {
    it("counts split words", () => {
        expect(countWords("foo bar")).toBe(2);
        expect(countWords("fooBar")).toBe(1);
        expect(countWords("Don't stop, iPhone 15!")).toBe(4);
        expect(countWords("well-known e-mail")).toBe(4);
        expect(countWords("")).toBe(0);
        expect(countWords({ text: "foo bar baz", locale: "en" })).toBe(3);
        expect(countWords({ text: "foo bar", locale: "en_US" })).toBe(2);
        expect(countWords({ text: "a", locale: "" })).toBe(1);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: 0 },
        { input: "e\u0301", expected: 1 },
        { input: "a\r\nb", expected: 2 },
        { input: "\uD800", expected: 0 },
        { input: "مرحبا", expected: 1 },
        { input: "你好", expected: 1 },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(countWords(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar", locale: "en" });
        expect(countWords(input)).toBe(2);
        expect(input).toEqual({ text: "foo bar", locale: "en" });
    });

    it("finishes a long string quickly", () => {
        const start = performance.now();
        expect(countWords("word ".repeat(20_000))).toBe(20_000);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
