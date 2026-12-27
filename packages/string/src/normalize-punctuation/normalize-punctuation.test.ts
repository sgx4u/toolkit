import { describe, expect, it } from "vitest";
import { plainPunctuationMap } from "../data/plain-punctuation.data.js";
import { normalizePunctuation } from "./normalize-punctuation.js";

describe("normalizePunctuation", () => {
    it("maps quotes, dashes, ellipsis and spaces", () => {
        expect(normalizePunctuation("“Hello” — she said…")).toBe(
            '"Hello" - she said...',
        );
        expect(normalizePunctuation("it’s")).toBe("it's");
        expect(normalizePunctuation("a\u00A0b")).toBe("a b");
        expect(normalizePunctuation("• item")).toBe("* item");
    });

    it("leaves letters, accents, emoji and zero-width characters", () => {
        expect(normalizePunctuation("Café 👨‍👩‍👧")).toBe("Café 👨‍👩‍👧");
        expect(normalizePunctuation("a\u200Bb")).toBe("a\u200Bb");
    });

    it("maps every character of the table", () => {
        for (const [from, to] of Object.entries(plainPunctuationMap)) {
            expect(normalizePunctuation(from)).toBe(to);
        }
    });
});
