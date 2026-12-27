import { describe, expect, it } from "vitest";
import { isSlug } from "./is-slug.js";

describe("isSlug", () => {
    it("matches every documented example", () => {
        expect(isSlug("hello-world")).toBe(true);
        expect(isSlug("café-au-lait")).toBe(true);
        expect(isSlug("-a")).toBe(false);
        expect(isSlug("A")).toBe(false);
    });

    it.each(["日本-語", "naïve", "e\u0301-a", "مرحبا", "x-1٣"])(
        "accepts %s",
        (input) => {
            expect(isSlug(input)).toBe(true);
        },
    );

    it.each(["Café", "ǅ", "a-Ä", "a_b", "a--b", "a-", "\u0301", "a-\u0301b"])(
        "rejects %s",
        (input) => {
            expect(isSlug(input)).toBe(false);
        },
    );

    it("covers empty text, emoji, CRLF and a lone surrogate", () => {
        expect(isSlug("")).toBe(false);
        expect(isSlug("👨‍👩‍👧")).toBe(false);
        expect(isSlug("a\r\nb")).toBe(false);
        expect(isSlug("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isSlug(`${"a-".repeat(50_000)}!`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
