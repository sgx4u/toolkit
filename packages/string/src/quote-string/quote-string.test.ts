import { describe, expect, it } from "vitest";
import { quoteString } from "./quote-string.js";

describe("quoteString", () => {
    it("quotes and escapes", () => {
        expect(quoteString("a")).toBe('"a"');
        expect(quoteString({ text: "a" })).toBe('"a"');
        expect(quoteString({ text: 'a"b', style: "double" })).toBe('"a\\"b"');
        expect(quoteString({ text: "a\\b" })).toBe('"a\\\\b"');
        expect(quoteString({ text: "a", style: "single" })).toBe("'a'");
        expect(quoteString({ text: "a`b", style: "backtick" })).toBe("`a\\`b`");
        expect(quoteString({ text: "${a}`", style: "backtick" })).toBe(
            "`\\${a}\\``",
        );
        expect(quoteString({ text: "${a}" })).toBe('"${a}"');
        expect(quoteString("")).toBe('""');
    });

    it.each([
        { input: "👨‍👩‍👧", expected: '"👨\u200d👩\u200d👧"' },
        { input: "e\u0301", expected: '"e\u0301"' },
        { input: "a\r\nb", expected: '"a\r\nb"' },
        { input: "\uD800", expected: '"\uD800"' },
        { input: "مرحبا", expected: '"مرحبا"' },
        { input: "你好", expected: '"你好"' },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(quoteString(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a", style: "double" as const });
        expect(quoteString(input)).toBe('"a"');
        expect(input).toEqual({ text: "a", style: "double" });
    });

    it("finishes a long string of quotes quickly", () => {
        const start = performance.now();
        expect(quoteString('"'.repeat(100_000)).startsWith('"')).toBe(true);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
