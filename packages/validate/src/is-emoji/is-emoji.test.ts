import { describe, expect, it } from "vitest";
import { isEmoji } from "./is-emoji.js";

describe("isEmoji", () => {
    it("accepts what Zod accepts", () => {
        expect(isEmoji("😀")).toBe(true);
        expect(isEmoji("👨‍👩‍👧‍👦")).toBe(true);
        expect(isEmoji("🇺🇸")).toBe(true);
        expect(isEmoji("👍🏽")).toBe(true);
        expect(isEmoji("❤️")).toBe(true);
        expect(isEmoji("☺")).toBe(true);
        expect(isEmoji("😀😀")).toBe(true);
    });

    it("rejects ordinary text and empty text", () => {
        expect(isEmoji("#")).toBe(false);
        expect(isEmoji("1")).toBe(false);
        expect(isEmoji("hello")).toBe(false);
        expect(isEmoji("")).toBe(false);
    });
});

describe("isEmoji with digits", () => {
    it("accepts digits beside an emoji and refuses them alone", () => {
        expect(isEmoji("👍123")).toBe(true);
        expect(isEmoji("12#")).toBe(false);
    });
});
