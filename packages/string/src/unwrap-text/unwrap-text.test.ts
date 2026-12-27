import { describe, expect, it } from "vitest";
import { unwrapText } from "./unwrap-text.js";

describe("unwrapText", () => {
    it("joins lines and keeps paragraph breaks", () => {
        expect(unwrapText("hello\nworld")).toBe("hello world");
        expect(unwrapText("hello\n\nworld")).toBe("hello\n\nworld");
        expect(unwrapText("hello\r\nworld")).toBe("hello world");
        expect(unwrapText("hello\n \nworld")).toBe("hello\n\nworld");
        expect(unwrapText("")).toBe("");
        expect(unwrapText(" a \t\n\t b ")).toBe("a b");
        expect(unwrapText("\u00a0a\u00a0\nb")).toBe("\u00a0a\u00a0 b");
        expect(unwrapText("a\n\n\u00a0\n\nb")).toBe("a\n\n\u00a0\n\nb");
        expect(unwrapText("a\f\nb")).toBe("a\f b");
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "\uD800", expected: "\uD800" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(unwrapText(input)).toBe(expected);
    });

    it("finishes a long wrapped block quickly", () => {
        const start = performance.now();
        expect(unwrapText("word\n".repeat(20_000)).startsWith("word ")).toBe(
            true,
        );
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
