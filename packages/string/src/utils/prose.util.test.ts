import { describe, expect, it } from "vitest";
import { countProseWords, splitSentenceTexts } from "./prose.util.js";

describe("splitSentenceTexts", () => {
    it("splits and trims sentences", () => {
        expect(splitSentenceTexts("Hello. World.", undefined).length).toBe(2);
        expect(splitSentenceTexts("", undefined)).toEqual([]);
        expect(splitSentenceTexts("   ", undefined)).toEqual([]);
    });

    it("splits a long run of abbreviations in linear time", () => {
        // Quadratic work takes many times the limit at this length.
        const text = "Dr. ".repeat(100_000);
        const started = performance.now();
        expect(splitSentenceTexts(text, undefined)).toEqual([text.trim()]);
        expect(performance.now() - started).toBeLessThan(2000);
    }, 30_000);
});

describe("countProseWords", () => {
    it("counts word-like segments", () => {
        expect(countProseWords("foo bar", undefined)).toBe(2);
        expect(countProseWords("", undefined)).toBe(0);
        expect(countProseWords("👨‍👩‍👧", undefined)).toBe(0);
    });
});
