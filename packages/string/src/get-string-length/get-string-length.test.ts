import { describe, expect, it } from "vitest";
import { getStringLength } from "./get-string-length.js";

describe("getStringLength", () => {
    it("counts graphemes, code points, and code units", () => {
        expect(getStringLength("")).toBe(0);
        expect(getStringLength("a😀")).toBe(2);
        expect(getStringLength({ text: "👨‍👩‍👧‍👦" })).toBe(1);
        expect(getStringLength({ text: "👨‍👩‍👧‍👦", unit: "codePoint" })).toBe(7);
        expect(getStringLength("🇺🇸")).toBe(1);
        expect(getStringLength("👍🏽")).toBe(1);
        expect(getStringLength("e\u0301")).toBe(1);
        expect(getStringLength({ text: "e\u0301", unit: "codePoint" })).toBe(2);
        expect(getStringLength({ text: "😀", unit: "codeUnit" })).toBe(2);
        expect(getStringLength("가")).toBe(1);
        expect(getStringLength("क्ष")).toBe(1);
        expect(getStringLength(" ")).toBe(1);
        expect(getStringLength("مرحبا")).toBe(5);
        expect(getStringLength("你好")).toBe(2);
        expect(getStringLength("a\r\nb")).toBe(3);
        expect(getStringLength("\uD800")).toBe(1);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "ab", unit: "grapheme" as const });
        expect(getStringLength(input)).toBe(2);
        expect(input).toEqual({ text: "ab", unit: "grapheme" });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(getStringLength(text)).toBe(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
