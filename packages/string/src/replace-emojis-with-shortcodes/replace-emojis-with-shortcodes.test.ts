import { describe, expect, it } from "vitest";
import { listEmojis } from "../list-emojis/list-emojis.js";
import { replaceEmojiShortcodes } from "../replace-emoji-shortcodes/replace-emoji-shortcodes.js";
import { setEmojiSkinTone } from "../set-emoji-skin-tone/set-emoji-skin-tone.js";
import { replaceEmojisWithShortcodes as replace } from "./replace-emojis-with-shortcodes.js";

describe("replaceEmojisWithShortcodes", () => {
    it("writes the preferred shortcode", () => {
        expect(replace("hi 😄")).toBe("hi :smile:");
        expect(replace("👍 🚀🚀")).toBe(":+1: :rocket::rocket:");
        expect(replace("🇮🇳 1️⃣")).toBe(":india: :one:");
    });

    it("reads an emoji with or without U+FE0F", () => {
        expect(replace("\u2764 \u2764\uFE0F")).toBe(":heart: :heart:");
    });

    it("writes one skin tone in the Slack form", () => {
        expect(replace("👋🏽")).toBe(":wave::skin-tone-4:");
        expect(replace("✌🏿")).toBe(":v::skin-tone-6:");
    });

    it("keeps what has no shortcode, and ordinary text", () => {
        expect(replace("🫱🏻‍🫲🏼")).toBe("🫱🏻‍🫲🏼");
        expect(replace("© 2026 10:30 ♥ #1")).toBe("© 2026 10:30 ♥ #1");
        expect(replace("")).toBe("");
    });

    it("gives codes that replaceEmojiShortcodes reads back", () => {
        const text = "ship 🚀 👋🏼 😄😄 ❤️";
        expect(replaceEmojiShortcodes(replace(text))).toBe(text);
    });

    it("reads back every skin tone that text follows", () => {
        const tones = [
            "light",
            "medium-light",
            "medium",
            "medium-dark",
            "dark",
        ] as const;
        let checked = 0;
        for (const { emoji, hasSkinTones, shortcodes } of listEmojis()) {
            if (!hasSkinTones || shortcodes.length === 0) continue;
            for (const tone of tones) {
                const toned = setEmojiSkinTone({ emoji, tone });
                for (const text of [toned, `${toned}ok`, `${toned}1`]) {
                    expect(replaceEmojiShortcodes(replace(text))).toBe(text);
                    checked++;
                }
            }
        }
        expect(checked).toBeGreaterThan(3000);
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        replace("👋🏽".repeat(20_000));
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
