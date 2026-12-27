import { describe, expect, it } from "vitest";
import { getEmojiName } from "./get-emoji-name.js";

describe("getEmojiName", () => {
    it("returns CLDR English short names", () => {
        expect(getEmojiName("😀")).toBe("grinning face");
        expect(getEmojiName("👍🏻")).toBe("thumbs up: light skin tone");
        expect(getEmojiName("🇺🇸")).toBe("flag: United States");
        expect(getEmojiName("hello")).toBeUndefined();
        expect(getEmojiName("")).toBeUndefined();
        expect(getEmojiName("!")).toBeUndefined();
        expect(getEmojiName("→")).toBeUndefined();
        expect(getEmojiName("#️⃣")).toBe("keycap: #");
        expect(getEmojiName("❤")).toBe("red heart");
        expect(getEmojiName("❤️")).toBe("red heart");
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(getEmojiName("a".repeat(100_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
