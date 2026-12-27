import { describe, expect, it } from "vitest";
import { stripIndent } from "./strip-indent.js";

describe("stripIndent", () => {
    it("keeps an unindented first line and does not drop newlines", () => {
        expect(stripIndent("a\n  b\n   c")).toBe("a\nb\n c");
        expect(stripIndent("\n  a\n")).toBe("\na\n");
        expect(stripIndent("")).toBe("");
        expect(stripIndent("a\r\n  b\r\n\r\n  c")).toBe("a\r\nb\r\n\r\nc");
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "\uD800", expected: "\uD800" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(stripIndent(input)).toBe(expected);
    });

    it("finishes a long indented block quickly", () => {
        const start = performance.now();
        expect(stripIndent("  a\n".repeat(25_000)).startsWith("a\n")).toBe(
            true,
        );
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
