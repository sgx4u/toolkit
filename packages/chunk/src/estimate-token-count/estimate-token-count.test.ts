import { describe, expect, it } from "vitest";

import { estimateTokenCount } from "./estimate-token-count.js";

describe("estimateTokenCount", () => {
    it("gives 0 for an empty string", () => {
        expect(estimateTokenCount("")).toBe(0);
    });

    it("gives 1 for one ASCII character", () => {
        expect(estimateTokenCount("a")).toBe(1);
    });

    it("rounds the quarter tokens of ASCII text up", () => {
        expect(estimateTokenCount("abcd")).toBe(1);
        expect(estimateTokenCount("abcde")).toBe(2);
        expect(estimateTokenCount("abcdefgh")).toBe(2);
    });

    it("counts one token per non-ASCII character", () => {
        expect(estimateTokenCount("नमस्ते")).toBe(6);
        expect(estimateTokenCount("こんにちは")).toBe(5);
    });

    it("adds the ASCII quarters and the other characters of mixed text", () => {
        expect(estimateTokenCount("abcd日本")).toBe(3);
        expect(estimateTokenCount("abcde日")).toBe(3);
    });

    it("counts an emoji outside the basic plane as one code point", () => {
        expect("😀".length).toBe(2);
        expect(estimateTokenCount("😀")).toBe(1);
        expect(estimateTokenCount("😀😀")).toBe(2);
    });

    it("counts whitespace as ASCII", () => {
        expect(estimateTokenCount("    ")).toBe(1);
        expect(estimateTokenCount("\n\t \r\n")).toBe(2);
    });

    it("never counts fewer for a longer text than for a text it starts with", () => {
        const text = "Hello, नमस्ते 😀 world! const x = 1;\n";
        const characters = Array.from(text);
        let previousCount = 0;
        for (let length = 1; length <= characters.length; length += 1) {
            const count = estimateTokenCount(
                characters.slice(0, length).join(""),
            );
            expect(count).toBeGreaterThanOrEqual(previousCount);
            expect(count).toBeGreaterThanOrEqual(1);
            previousCount = count;
        }
    });
});
