import { describe, expect, it } from "vitest";
import { countSyllables } from "./count-syllables.js";

describe("countSyllables", () => {
    it("counts English syllables", () => {
        expect(countSyllables("hello")).toBe(2);
        expect(countSyllables("the cat sat")).toBe(3);
        expect(countSyllables("")).toBe(0);
        expect(countSyllables("queue")).toBe(1);
        expect(countSyllables("business")).toBe(2);
        expect(countSyllables("a")).toBe(1);
    });

    it.each([
        ["wanted", 2],
        ["created", 3],
        ["area", 3],
        ["idea", 3],
        ["rhythm", 2],
        ["chocolate", 2],
        ["Wednesday", 2],
        ["don't", 1],
        ["couldn’t", 2],
        ["café", 2],
        ["résumé", 3],
        ["constructor", 3],
    ])("counts the syllables of %s", (word, syllables) => {
        expect(countSyllables(word)).toBe(syllables);
    });

    it.each([
        ["blorped", 1],
        ["flindle", 2],
        ["snorkes", 1],
        ["vambled", 2],
        ["wixes", 2],
        ["plogue", 1],
        ["zorfnically", 3],
        ["trizz's", 2],
        ["glopely", 2],
        ["blité", 2],
        ["piqué", 2],
        ["manqué", 2],
        ["plaqué", 2],
        ["appliqué", 3],
        ["fatigué", 3],
        ["risqué", 2],
    ])("estimates %s, which is in no dictionary", (word, syllables) => {
        expect(countSyllables(word)).toBe(syllables);
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(countSyllables("cat ".repeat(20_000))).toBe(20_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        ["poem", "poem's", 0],
        ["quiet", "quiet’s", 0],
        ["chocolate", "chocolate's", 0],
        ["several", "several's", 0],
        ["business", "business's", 1],
    ])("counts %s with a possessive ending", (word, possessive, added) => {
        expect(countSyllables(possessive)).toBe(countSyllables(word) + added);
    });

    it.each([
        ["axe's", 2],
        ["cache's", 2],
        ["niche's", 2],
        ["mustache's", 3],
        ["stomach's", 2],
        ["epoch's", 2],
        ["ache's", 1],
        ["church's", 2],
    ])("counts the possessive %s as %i", (word, count) => {
        expect(countSyllables(word)).toBe(count);
    });
});
