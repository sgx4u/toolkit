import { describe, expect, it } from "vitest";
import { hasHalfWidthCharacter } from "./has-half-width-character.js";

describe("hasHalfWidthCharacter", () => {
    it("detects halfwidth forms", () => {
        expect(hasHalfWidthCharacter("ｱ")).toBe(true);
        expect(hasHalfWidthCharacter("abc")).toBe(false);
        expect(hasHalfWidthCharacter("あ")).toBe(false);
        expect(hasHalfWidthCharacter("")).toBe(false);
        expect(hasHalfWidthCharacter("👨‍👩‍👧")).toBe(false);
        expect(hasHalfWidthCharacter("e\u0301")).toBe(false);
        expect(hasHalfWidthCharacter("مرحبا")).toBe(false);
        expect(hasHalfWidthCharacter("你好")).toBe(false);
        expect(hasHalfWidthCharacter("a\r\nb")).toBe(false);
        expect(hasHalfWidthCharacter("\uD800")).toBe(false);
        expect(hasHalfWidthCharacter("\uFFE8")).toBe(true);
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(hasHalfWidthCharacter(text)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
