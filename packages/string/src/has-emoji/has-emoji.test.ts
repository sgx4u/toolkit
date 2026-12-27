import { describe, expect, it } from "vitest";
import { hasEmoji } from "./has-emoji.js";

describe("hasEmoji", () => {
    it("finds emoji graphemes and ignores text-style marks", () => {
        expect(hasEmoji("hi 😀")).toBe(true);
        expect(hasEmoji("🇺🇸")).toBe(true);
        expect(hasEmoji("1️⃣")).toBe(true);
        expect(hasEmoji("👍🏽")).toBe(true);
        expect(hasEmoji("👨‍👩‍👧")).toBe(true);
        expect(hasEmoji("©️")).toBe(true);
        expect(hasEmoji("©")).toBe(false);
        expect(hasEmoji("1")).toBe(false);
        expect(hasEmoji("#")).toBe(false);
        expect(hasEmoji("*")).toBe(false);
        expect(hasEmoji("")).toBe(false);
        expect(hasEmoji("hello")).toBe(false);
    });

    it("finds emoji typed without U+FE0F", () => {
        for (const text of ["❤", "☀", "✈", "⚠", "☝🏽", "👁‍🗨", "🏳‍⚧", "⏱", "🅰"]) {
            expect(hasEmoji(`a ${text} b`), text).toBe(true);
        }
    });

    it("keeps a picture by default that has U+FE0E", () => {
        expect(hasEmoji("\u231A\uFE0E")).toBe(true);
    });

    it("leaves characters that are ordinary text", () => {
        const texts = [
            "©",
            "®",
            "™",
            "‼",
            "⁉",
            "ℹ",
            "→",
            "↔",
            "⬅",
            "➡",
            "⌨",
            "▶",
        ];
        texts.push("♠", "♣", "♥", "♦", "♀", "♂", "✔", "✖", "✓", "❤\uFE0E", "①");
        for (const text of texts) {
            expect(hasEmoji(text), text).toBe(false);
        }
    });

    it("knows the latest emoji when the runtime does", () => {
        for (const emoji of ["\u{1FADD}", "\u{1F6D9}"]) {
            expect(hasEmoji(emoji)).toBe(/\p{Emoji}/u.test(emoji));
        }
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(hasEmoji(`${"a".repeat(100_000)}😀`)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
