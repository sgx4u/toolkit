import { describe, expect, it } from "vitest";
import { escapeHiddenCharacters } from "./escape-hidden-characters.js";

describe("escapeHiddenCharacters", () => {
    it.each([
        ["pay\u200Bpal", "pay<U+200B>pal"],
        ["a\u0000\u{E0041}", "a<U+0000><U+E0041>"],
        ["plain 👨‍👩‍👧", "plain 👨‍👩‍👧"],
        ["", ""],
    ])("writes %j", (text, expected) => {
        expect(escapeHiddenCharacters(text)).toBe(expected);
    });

    it("marks only the kinds asked for", () => {
        expect(
            escapeHiddenCharacters({ text: "a\u200B\u00AD", kinds: ["bidi"] }),
        ).toBe("a\u200B\u00AD");
    });
});
