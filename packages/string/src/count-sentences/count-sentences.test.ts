import { describe, expect, it } from "vitest";
import { countSentences } from "./count-sentences.js";

describe("countSentences", () => {
    it("counts sentences", () => {
        expect(countSentences("Hello. World.")).toBe(2);
        expect(countSentences("")).toBe(0);
        expect(countSentences({ text: "Hello.", locale: "en_US" })).toBe(1);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: 1 },
        { input: "e\u0301", expected: 1 },
        { input: "a\r\nb", expected: 2 },
        { input: "\uD800", expected: 1 },
        { input: "مرحبا", expected: 1 },
        { input: "你好", expected: 1 },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(countSentences(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "Hello.", locale: "en" });
        expect(countSentences(input)).toBe(1);
        expect(input).toEqual({ text: "Hello.", locale: "en" });
    });

    it("finishes a long string quickly", () => {
        const start = performance.now();
        expect(countSentences("a. ".repeat(40_000))).toBeGreaterThan(0);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
