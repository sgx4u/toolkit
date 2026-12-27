import { describe, expect, it } from "vitest";
import { normalizeLineEndings } from "./normalize-line-endings.js";

describe("normalizeLineEndings", () => {
    it("rewrites the three line breaks", () => {
        expect(normalizeLineEndings("a\r\nb\rc")).toBe("a\nb\nc");
        expect(normalizeLineEndings("a\nb")).toBe("a\nb");
        expect(normalizeLineEndings("")).toBe("");
        expect(normalizeLineEndings({ text: "a\nb", lineEnding: "\r\n" })).toBe(
            "a\r\nb",
        );
        expect(normalizeLineEndings({ text: "a\nb", lineEnding: "\r" })).toBe(
            "a\rb",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a\r\nb" });
        expect(normalizeLineEndings(input)).toBe("a\nb");
        expect(input).toEqual({ text: "a\r\nb" });
    });

    it("finishes a long input quickly", () => {
        const text = "a\r\n".repeat(30_000);
        const started = Date.now();
        expect(normalizeLineEndings(text).includes("\r")).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
