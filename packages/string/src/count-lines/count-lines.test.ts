import { describe, expect, it } from "vitest";
import { countLines } from "./count-lines.js";

describe("countLines", () => {
    it("counts lines", () => {
        expect(countLines("a\nb")).toBe(2);
        expect(countLines({ text: "a\n\nb", omitEmpty: true })).toBe(2);
        expect(countLines("")).toBe(1);
        expect(countLines({ text: "\n\n", omitEmpty: true })).toBe(0);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: 1 },
        { input: "e\u0301", expected: 1 },
        { input: "a\r\nb", expected: 2 },
        { input: "\uD800", expected: 1 },
        { input: "مرحبا", expected: 1 },
        { input: "你好", expected: 1 },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(countLines(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a\nb", omitEmpty: false });
        expect(countLines(input)).toBe(2);
        expect(input).toEqual({ text: "a\nb", omitEmpty: false });
    });

    it("finishes a long run of line breaks quickly", () => {
        const start = performance.now();
        expect(countLines("\n".repeat(100_000))).toBe(100_001);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
