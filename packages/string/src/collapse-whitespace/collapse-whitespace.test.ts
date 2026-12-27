import { describe, expect, it } from "vitest";
import { collapseWhitespace } from "./collapse-whitespace.js";

describe("collapseWhitespace", () => {
    it("collapses runs and trims ends", () => {
        expect(collapseWhitespace("  a   b  ")).toBe("a b");
        expect(collapseWhitespace("a\u00A0\u00A0b")).toBe("a b");
        expect(collapseWhitespace("\uFEFFa")).toBe("\uFEFFa");
        expect(collapseWhitespace("")).toBe("");
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "a\r\nb", expected: "a b" },
        { input: "\uD800 a", expected: "\uD800 a" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(collapseWhitespace(input)).toBe(expected);
    });

    it("does not change a frozen string", () => {
        const text = Object.freeze("  a  b  ");
        expect(collapseWhitespace(text)).toBe("a b");
        expect(text).toBe("  a  b  ");
    });

    it("finishes a long whitespace run quickly", () => {
        const start = performance.now();
        expect(collapseWhitespace(" ".repeat(100_000) + "a")).toBe("a");
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
