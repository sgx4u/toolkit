import { describe, expect, it } from "vitest";
import { isCapitalized } from "./is-capitalized.js";

describe("isCapitalized", () => {
    it("matches every example", () => {
        expect(isCapitalized("Hello")).toBe(true);
        expect(isCapitalized("hello")).toBe(false);
        expect(isCapitalized("Éclair")).toBe(true);
    });

    it("looks at the first grapheme", () => {
        expect(isCapitalized("")).toBe(false);
        expect(isCapitalized("1abc")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isCapitalized("👨‍👩‍👧")).toBe(false);
        expect(isCapitalized("e\u0301")).toBe(false);
        expect(isCapitalized("A\r\nb")).toBe(true);
        expect(isCapitalized("\uD800A")).toBe(false);
        expect(isCapitalized("مرحبا")).toBe(false);
        expect(isCapitalized("你好")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = `A${"a".repeat(99_999)}`;
        const started = Date.now();
        expect(isCapitalized(hostile)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
