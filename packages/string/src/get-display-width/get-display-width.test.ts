import { describe, expect, it } from "vitest";
import { getDisplayWidth } from "./get-display-width.js";

describe("getDisplayWidth", () => {
    it("measures columns and ignores ANSI by default", () => {
        expect(getDisplayWidth({ text: "a" })).toBe(1);
        expect(getDisplayWidth({ text: "あ" })).toBe(2);
        expect(getDisplayWidth({ text: "Ａ" })).toBe(2);
        expect(getDisplayWidth({ text: "ｱ" })).toBe(1);
        expect(getDisplayWidth({ text: "👨‍👩‍👧‍👦" })).toBe(2);
        expect(getDisplayWidth({ text: "👨‍👩‍👧‍👧" })).toBe(2);
        expect(getDisplayWidth({ text: "🇺🇸" })).toBe(2);
        expect(getDisplayWidth({ text: "e\u0301" })).toBe(1);
        expect(getDisplayWidth({ text: "\t" })).toBe(0);
        expect(getDisplayWidth({ text: "§" })).toBe(1);
        expect(getDisplayWidth({ text: "\u001b[31mred\u001b[0m" })).toBe(3);
        expect(
            getDisplayWidth({
                text: "\u001b[31mred\u001b[0m",
                countAnsiEscapeCodes: true,
            }),
        ).toBeGreaterThan(3);
        expect(getDisplayWidth("")).toBe(0);
        expect(getDisplayWidth("👨‍👩‍👧")).toBe(2);
        expect(getDisplayWidth("مرحبا")).toBe(5);
        expect(getDisplayWidth("你好")).toBe(4);
        expect(getDisplayWidth("©")).toBe(1);
        expect(getDisplayWidth("❤")).toBe(1);
        expect(getDisplayWidth("❤\ufe0f")).toBe(2);
        expect(getDisplayWidth("\u1112\u1161\u11ab")).toBe(2);
        expect(getDisplayWidth("ab\u001bécd")).toBe(5);
        expect(getDisplayWidth("a\r\nb")).toBe(2);
        expect(getDisplayWidth("\uD800")).toBe(1);
        expect(getDisplayWidth("あ")).toBe(2);
    });

    it("measures ANSI escape codes", () => {
        const escape = "\u001b";
        expect(getDisplayWidth(`${escape}[31mred${escape}[0m`)).toBe(3);
        expect(
            getDisplayWidth({
                text: `${escape}[31mred${escape}[0m`,
                countAnsiEscapeCodes: true,
            }),
        ).toBe(12);
        expect(getDisplayWidth(`${escape}éab`)).toBe(3);
        expect(
            getDisplayWidth({
                text: `a${escape}[31m`,
                countAnsiEscapeCodes: true,
            }),
        ).toBe(6);
        expect(
            getDisplayWidth({
                text: `${escape}[31mあ`,
                countAnsiEscapeCodes: true,
            }),
        ).toBe(7);
        expect(getDisplayWidth("\u001b[31mあa\u001b[0m")).toBe(3);
    });

    it("gives every printable ASCII character one column and every control none", () => {
        for (let code = 0; code < 128; code += 1) {
            const expected = code >= 32 && code < 127 ? 1 : 0;
            expect([code, getDisplayWidth(String.fromCharCode(code))]).toEqual([
                code,
                expected,
            ]);
        }
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "あ" });
        expect(getDisplayWidth(input)).toBe(2);
        expect(input).toEqual({ text: "あ" });
    });

    it("finishes a long input quickly", () => {
        const text = `${"\u001b[31m"}${"a".repeat(100_000)}`;
        const started = Date.now();
        expect(getDisplayWidth(text)).toBe(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("follows the East Asian Width of Unicode 18.0.0", () => {
        const wide = [0x2630, 0x1aff0, 0x1d300, 0x1faeb, 0x20000];
        for (const codePoint of wide) {
            const text = String.fromCodePoint(codePoint);
            expect([codePoint, getDisplayWidth(text)]).toEqual([codePoint, 2]);
        }
        // Ambiguous, between two wide ranges.
        expect(getDisplayWidth("\u3248")).toBe(1);
    });
});
