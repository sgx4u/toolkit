import { describe, expect, it } from "vitest";
import { hasFullWidthCharacter } from "./has-full-width-character.js";

describe("hasFullWidthCharacter", () => {
    it("detects wide characters and emoji", () => {
        expect(hasFullWidthCharacter("あ")).toBe(true);
        expect(hasFullWidthCharacter("Ａ")).toBe(true);
        expect(hasFullWidthCharacter("😀")).toBe(true);
        expect(hasFullWidthCharacter("abc")).toBe(false);
        expect(hasFullWidthCharacter("")).toBe(false);
        expect(hasFullWidthCharacter("👨‍👩‍👧")).toBe(true);
        expect(hasFullWidthCharacter("e\u0301")).toBe(false);
        expect(hasFullWidthCharacter("مرحبا")).toBe(false);
        expect(hasFullWidthCharacter("你好")).toBe(true);
        expect(hasFullWidthCharacter("a\r\nb")).toBe(false);
        expect(hasFullWidthCharacter("\uD800")).toBe(false);
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(hasFullWidthCharacter(text)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("does not take a grapheme of two narrow characters for a wide one", () => {
        expect(hasFullWidthCharacter("हिन्दी")).toBe(false);
        expect(hasFullWidthCharacter("தமிழ்")).toBe(false);
    });

    it("finds a wide character next to a halfwidth mark", () => {
        expect(hasFullWidthCharacter("あ\uff9e")).toBe(true);
    });
});
