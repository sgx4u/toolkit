import { describe, expect, it } from "vitest";
import { splitAnsiParts } from "./ansi.util.js";

describe("ansi", () => {
    it("splits CSI, OSC, command strings and short sequences", () => {
        expect(splitAnsiParts("ab")).toEqual([{ text: "ab", isEscape: false }]);
        expect(splitAnsiParts("\u001b[31mred\u001b[0m")).toEqual([
            { text: "\u001b[31m", isEscape: true },
            { text: "red", isEscape: false },
            { text: "\u001b[0m", isEscape: true },
        ]);
        expect(splitAnsiParts("\u001b]0;title\u0007x")).toEqual([
            { text: "\u001b]0;title\u0007", isEscape: true },
            { text: "x", isEscape: false },
        ]);
        expect(splitAnsiParts("\u001b]0;title\u001b\\x")[0]?.isEscape).toBe(
            true,
        );
        expect(splitAnsiParts("\u001bPdata\u001b\\")[0]?.isEscape).toBe(true);
        expect(splitAnsiParts("\u001b(Babc")[0]).toEqual({
            text: "\u001b(B",
            isEscape: true,
        });
    });

    it("keeps an ESC that starts no sequence", () => {
        expect(splitAnsiParts("\u001b")).toEqual([
            { text: "\u001b", isEscape: false },
        ]);
        expect(splitAnsiParts("a\u001béb")).toEqual([
            { text: "a\u001béb", isEscape: false },
        ]);
        expect(splitAnsiParts("\u001b[31")).toEqual([
            { text: "\u001b[31", isEscape: false },
        ]);
        expect(splitAnsiParts("\u001b]unterminated")).toEqual([
            { text: "\u001b]unterminated", isEscape: false },
        ]);
        expect(splitAnsiParts("\u001bPunterminated")).toEqual([
            { text: "\u001bPunterminated", isEscape: false },
        ]);
        expect(splitAnsiParts("\u001b]0;title\u001b\\")).toEqual([
            { text: "\u001b]0;title\u001b\\", isEscape: true },
        ]);
        expect(
            splitAnsiParts("\u001b]first\u001b]second\u0007").some(
                (part) => part.isEscape,
            ),
        ).toBe(true);
        expect(splitAnsiParts("\u001b[")).toEqual([
            { text: "\u001b[", isEscape: false },
        ]);
        expect(splitAnsiParts("\u001b[\u0001")).toEqual([
            { text: "\u001b[\u0001", isEscape: false },
        ]);
        expect(splitAnsiParts("\u001b ")).toEqual([
            { text: "\u001b ", isEscape: false },
        ]);
    });

    it("finishes a long unfinished escape quickly", () => {
        const text = `\u001b]${"a".repeat(100_000)}`;
        const started = Date.now();
        splitAnsiParts(text);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
