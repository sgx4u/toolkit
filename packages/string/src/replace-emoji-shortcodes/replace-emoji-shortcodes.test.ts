import { describe, expect, it } from "vitest";
import { replaceEmojiShortcodes } from "./replace-emoji-shortcodes.js";

describe("replaceEmojiShortcodes", () => {
    it("replaces known codes and leaves unknown ones", () => {
        expect(replaceEmojiShortcodes("hello :smile:")).toBe("hello 😄");
        expect(replaceEmojiShortcodes(":not_a_code:")).toBe(":not_a_code:");
        expect(replaceEmojiShortcodes(":")).toBe(":");
        expect(replaceEmojiShortcodes("")).toBe("");
        expect(replaceEmojiShortcodes(":+1:")).toBe("👍");
    });

    it("leaves codes that touch a Latin letter or a digit", () => {
        for (const text of [
            "a:b:c",
            "urn:a:b",
            "12:100:00",
            "ok:smile:",
            ":smile:ok",
            "e\u0301:smile:",
        ]) {
            expect(replaceEmojiShortcodes(text)).toBe(text);
        }
    });

    it("replaces codes next to other characters and each other", () => {
        expect(replaceEmojiShortcodes(":smile::wave:")).toBe("😄👋");
        expect(replaceEmojiShortcodes("(:smile:)!")).toBe("(😄)!");
        expect(replaceEmojiShortcodes("ありがとう:smile:です")).toBe(
            "ありがとう😄です",
        );
        expect(replaceEmojiShortcodes("नमस्ते:smile:")).toBe("नमस्ते😄");
        expect(replaceEmojiShortcodes("❤️:smile: 1️⃣:wave:")).toBe("❤️😄 1️⃣👋");
        expect(replaceEmojiShortcodes("10:30 :a: b")).toBe("10:30 🅰️ b");
    });

    it("applies a Slack skin tone", () => {
        expect(replaceEmojiShortcodes(":wave::skin-tone-2:")).toBe("👋🏻");
        expect(replaceEmojiShortcodes("hi :wave::skin-tone-6:!")).toBe(
            "hi 👋🏿!",
        );
        expect(replaceEmojiShortcodes("👋:skin-tone-3: ✌️:skin-tone-4:")).toBe(
            "👋🏼 ✌🏽",
        );
        expect(replaceEmojiShortcodes("x 👋🏿:skin-tone-2:")).toBe("x 👋🏻");
    });

    it("reads a skin tone that text follows", () => {
        expect(replaceEmojiShortcodes("👋:skin-tone-3:x")).toBe("👋🏼x");
        expect(replaceEmojiShortcodes(":+1::skin-tone-4:ok")).toBe("👍🏽ok");
        expect(replaceEmojiShortcodes(":v::skin-tone-6:2")).toBe("✌🏿2");
    });

    it("leaves a skin tone that has nothing to tone", () => {
        expect(replaceEmojiShortcodes(":smile::skin-tone-3:")).toBe(
            "😄:skin-tone-3:",
        );
        for (const text of [
            ":skin-tone-3:",
            "a :skin-tone-3:",
            "👋 :skin-tone-3:",
            "👋:skin-tone-1:",
            "ok:wave::skin-tone-3:",
        ]) {
            expect(replaceEmojiShortcodes(text)).toBe(text);
        }
    });

    it("stays fast with many colons and tones", () => {
        const started = Date.now();
        replaceEmojiShortcodes(":".repeat(100_000));
        replaceEmojiShortcodes("👋:skin-tone-3:".repeat(10_000));
        replaceEmojiShortcodes(`${"\u0301".repeat(50_000)}:smile:`);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(replaceEmojiShortcodes(`${"a".repeat(100_000)} :smile:`)).toBe(
            `${"a".repeat(100_000)} 😄`,
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
