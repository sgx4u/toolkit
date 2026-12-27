import { describe, expect, it } from "vitest";
import { listEmojis } from "../list-emojis/list-emojis.js";
import { setEmojiSkinTone } from "./set-emoji-skin-tone.js";
import type { EmojiSkinToneType } from "./set-emoji-skin-tone.type.js";

/** `emoji` in `tone`. */
function set(emoji: string, tone: EmojiSkinToneType): string {
    return setEmojiSkinTone({ emoji, tone });
}

describe("setEmojiSkinTone", () => {
    it("adds, changes and removes a tone", () => {
        expect(set("👋", "light")).toBe("👋🏻");
        expect(set("👋🏻", "dark")).toBe("👋🏿");
        expect(set("👋🏿", "none")).toBe("👋");
    });

    it("handles U+FE0F and joined sequences", () => {
        expect(set("✌️", "medium")).toBe("✌🏽");
        expect(set("✌", "none")).toBe("✌️");
        expect(set("✌🏽", "none")).toBe("✌️");
        expect(set("🏃‍♀️", "dark")).toBe("🏃🏿‍♀️");
        expect(set("👨‍💻", "medium-light")).toBe("👨🏼‍💻");
        expect(set("🧑‍🤝‍🧑", "medium-dark")).toBe("🧑🏾‍🤝‍🧑🏾");
    });

    it("gives everybody one tone when there are two", () => {
        expect(set("🫱🏻‍🫲🏼", "dark")).toBe("🤝🏿");
        expect(set("🫱🏻‍🫲🏼", "none")).toBe("🤝");
        expect(set("👩🏻‍🤝‍👨🏿", "medium")).toBe("👫🏽");
    });

    it("drops a loose skin tone beside the emoji", () => {
        expect(set("🏿👋", "light")).toBe("👋🏻");
        expect(set("🏿👋", "none")).toBe("👋");
    });

    it("leaves other text as it is", () => {
        for (const text of ["😀", "👨‍👩‍👧", "a", "", "👋👋", "🏽"]) {
            expect(set(text, "dark")).toBe(text);
            expect(set(text, "none")).toBe(text);
        }
    });

    it("works for every listed emoji with skin tones", () => {
        const toned = listEmojis().filter((item) => item.hasSkinTones);
        expect(toned.length).toBeGreaterThan(300);
        for (const { emoji } of toned) {
            const dark = set(emoji, "dark");
            expect(dark).toContain("\u{1F3FF}");
            expect(set(dark, "none")).toBe(emoji);
        }
    });
});
