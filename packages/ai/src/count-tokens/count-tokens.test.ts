import { describe, expect, it } from "vitest";

import { countTokens } from "./count-tokens.js";

/** Official o200k_base counts, with special tokens counted as ordinary text. */
const fixedCounts: [text: string, count: number][] = [
    ["", 0],
    ["hello", 1],
    ["Hello, world!", 4],
    ["hello world", 2],
    ["a", 1],
    [" a", 1],
    ["   ", 1],
    ["\n", 1],
    ["\n\n", 1],
    ["foo\nbar", 3],
    ["It's John's.", 3],
    ["XMLHttpRequest", 3],
    ["1234567890", 4],
    ["  leading", 2],
    ["trailing  ", 3],
    ["नमस्ते", 4],
    ["你好世界", 2],
    ["こんにちは", 1],
    ["مرحبا", 2],
    ["😀🎉", 3],
    ["🏳️‍🌈", 6],
    ["👩‍👩‍👧‍👦", 11],
    ["café", 2],
    ["cafe\u0301", 3],
    ["const x = 1;", 6],
    ['<div class="a">Hi</div>', 9],
    ['{"a":1,"b":[true,null]}', 10],
    ["<|endoftext|>", 7],
    ["hello <|endoftext|> world", 9],
    ["a".repeat(100), 13],
    ["The quick brown fox jumps over the lazy dog.", 10],
    ["\t\t  \n\n", 2],
    ["line1\r\nline2", 5],
    [" ", 1],
];

describe("countTokens", () => {
    it.each(fixedCounts)("counts %j as %i tokens", (text, count) => {
        expect(countTokens(text)).toBe(count);
    });

    it("counts a lone surrogate as the replacement character", () => {
        expect(countTokens("\uD800")).toBe(countTokens("\uFFFD"));
        expect(countTokens("a\uD800b")).toBe(
            countTokens("a") + countTokens("\uFFFD") + countTokens("b"),
        );
    });

    it("counts a long run of one letter without a quadratic blow-up", () => {
        const text = "a".repeat(200_000);
        const started = Date.now();

        expect(countTokens(text)).toBe(25_000);
        expect(Date.now() - started).toBeLessThan(5_000);
    });

    it("counts a piece that is a whole token of the vocabulary as 1", () => {
        expect(countTokens(" international")).toBe(1);
        expect(countTokens("function")).toBe(1);
        // Not ASCII: these two characters are not the two bytes of `é`.
        expect(countTokens("Ã©")).toBe(2);
    });

    it("throws a RangeError for a run too long for the regular expression", () => {
        expect(() => countTokens("中".repeat(5_000_000))).toThrow(RangeError);
        expect(() => countTokens(`€ ${"a".repeat(5_000_000)}`)).toThrow(
            RangeError,
        );
    });

    it("reads a long s in a contraction as an s, as the encoding does", () => {
        // The encoding ignores case there, and U+017F folds to `s`.
        expect(countTokens("a'ſ'sthe")).toBe(6);
    });

    it("reads whitespace as the encoding does", () => {
        // A byte order mark is not whitespace for the encoding, and U+0085 is.
        expect(countTokens("\uFEFFx \u0085 y")).toBe(5);
        expect(countTokens("I'LL don'T")).toBe(5);
    });
});
