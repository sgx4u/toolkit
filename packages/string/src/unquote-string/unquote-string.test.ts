import { describe, expect, it } from "vitest";
import { quoteString } from "../quote-string/quote-string.js";
import { unquoteString } from "./unquote-string.js";

describe("unquoteString", () => {
    it("removes one matching pair and unescapes it", () => {
        expect(unquoteString('"a"')).toBe("a");
        expect(unquoteString("a")).toBe("a");
        expect(unquoteString("'ab'")).toBe("ab");
        expect(unquoteString("`ab`")).toBe("ab");
        expect(unquoteString('"a\\"b"')).toBe('a"b');
        expect(unquoteString('"a\\\\b"')).toBe("a\\b");
        expect(unquoteString({ text: "'a'", style: "single" })).toBe("a");
        expect(unquoteString({ text: "'a'", style: "double" })).toBe("'a'");
        expect(unquoteString(quoteString('a"b\\c'))).toBe('a"b\\c');
        expect(unquoteString("")).toBe("");
        expect(unquoteString('"')).toBe('"');
        expect(unquoteString(`"a${"\u005c"}nb"`)).toBe(`a${"\u005c"}nb`);
        expect(unquoteString("`\\${a}\\\\`")).toBe("${a}\\");
        expect(unquoteString('"\\${a}"')).toBe("\\${a}");
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "a\r\nb", expected: "a\r\nb" },
        { input: "\uD800", expected: "\uD800" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(unquoteString(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: '"a"', style: "double" as const });
        expect(unquoteString(input)).toBe("a");
        expect(input).toEqual({ text: '"a"', style: "double" });
    });

    it("finishes a long quoted string quickly", () => {
        const start = performance.now();
        expect(unquoteString(`"${"a".repeat(100_000)}"`)).toHaveLength(100_000);
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it("gives an empty text for a pair of quotes alone", () => {
        expect(unquoteString('""')).toBe("");
    });
});
