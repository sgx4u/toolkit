import { describe, expect, it } from "vitest";
import { isPlural } from "./is-plural.js";

describe("isPlural", () => {
    it("detects plurals and uncountables", () => {
        expect(isPlural("cats")).toBe(true);
        expect(isPlural("cat")).toBe(false);
        expect(isPlural("sheep")).toBe(true);
        expect(isPlural("")).toBe(false);
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(isPlural("👨‍👩‍👧")).toBe(false);
        expect(isPlural("e\u0301")).toBe(false);
        expect(isPlural("مرحبا")).toBe(false);
        expect(isPlural("你好")).toBe(false);
        expect(isPlural("a\r\nb")).toBe(false);
        expect(isPlural("\uD800")).toBe(false);
    });

    it.each([
        "volcanos",
        "volcanoes",
        "mangos",
        "mangoes",
        "cacti",
        "persons",
        "FIREMEN",
    ])("accepts %s", (text) => {
        expect(isPlural(text)).toBe(true);
    });

    it.each(["volcano", "cactus", "fireman", "Human", "specimen"])(
        "rejects %s",
        (text) => {
            expect(isPlural(text)).toBe(false);
        },
    );

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = `${"a".repeat(99_999)}s`;
        const started = Date.now();
        expect(isPlural(text)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("does not take a possessive as a plural", () => {
        expect(isPlural("child's")).toBe(false);
    });
});

describe("isPlural with an acronym", () => {
    it.each(["MCUs", "TPUs", "IMUs", "OSes"])(
        "reports %s as plural",
        (word) => {
            expect(isPlural(word)).toBe(true);
        },
    );
});

describe("isPlural and text with no word", () => {
    it.each(["", "   ", "..."])("is false for %j", (text) => {
        expect(isPlural(text)).toBe(false);
    });
});
