import { describe, expect, it } from "vitest";
import { getEmojiCatalog } from "./emoji-catalog.util.js";

describe("getEmojiCatalog", () => {
    it("has a name for every emoji and no skin tones", () => {
        const catalog = getEmojiCatalog();
        expect(catalog.length).toBeGreaterThan(1900);
        expect(catalog.every((item) => item.name !== "")).toBe(true);
        expect(
            catalog.some((item) => /[\u{1F3FB}-\u{1F3FF}].+/u.test(item.emoji)),
        ).toBe(false);
        expect(new Set(catalog.map((item) => item.emoji)).size).toBe(
            catalog.length,
        );
    });
});
