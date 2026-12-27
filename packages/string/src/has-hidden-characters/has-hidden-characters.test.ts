import { describe, expect, it } from "vitest";
import { hasHiddenCharacters } from "./has-hidden-characters.js";

describe("hasHiddenCharacters", () => {
    it.each([
        ["pay\u200Bpal", true],
        ["👨‍👩‍👧", false],
        ["", false],
    ])("answers for %j", (text, expected) => {
        expect(hasHiddenCharacters(text)).toBe(expected);
    });

    it("looks only for the kinds asked for", () => {
        expect(hasHiddenCharacters({ text: "a\u200B", kinds: ["tag"] })).toBe(
            false,
        );
    });
});
