import { describe, expect, it } from "vitest";
import { stripAnsi } from "./strip-ansi.js";

describe("stripAnsi", () => {
    it("removes a color sequence", () => {
        expect(stripAnsi("\u001b[31mred\u001b[0m")).toBe("red");
        expect(stripAnsi("plain")).toBe("plain");
        expect(stripAnsi("")).toBe("");
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "a\r\nb", expected: "a\r\nb" },
        { input: "\uD800", expected: "\uD800" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(stripAnsi(input)).toBe(expected);
    });

    const escape = "\u001b";
    const bell = "\u0007";
    const backslash = "\u005c";

    it.each([
        { value: `a${escape}`, expected: "a" },
        { value: `${escape}éx`, expected: "éx" },
        { value: `${escape}[1;31mx`, expected: "x" },
        { value: `${escape}[31`, expected: "[31" },
        { value: `${escape}[3\u0001mx`, expected: "[3\u0001mx" },
        { value: `${escape}[ qx`, expected: "x" },
        { value: `${escape}]0;title${bell}x`, expected: "x" },
        {
            value: `${escape}]0;title${escape}${backslash}x`,
            expected: "x",
        },
        { value: `${escape}]0;ti${escape}tle${bell}x`, expected: "x" },
        { value: `${escape}]0;title`, expected: "]0;title" },
        { value: `${escape}Mx`, expected: "x" },
        { value: `${escape}~x`, expected: "x" },
        { value: `${escape}\u0020éx`, expected: " éx" },
        { value: "ab\u001bécd", expected: "abécd" },
        { value: "\u001b]0;a\u0007b\u001b]c", expected: "b]c" },
        { value: "\u001b7a\u001b8", expected: "a" },
        { value: "\u001b(B\u001b[mx", expected: "x" },
        { value: "\u001bcA", expected: "A" },
        { value: "\u001bPq#0;2;0\u001b\\x", expected: "x" },
        {
            value: "\u001b_a\u001b\\b\u001bXc\u001b\\d\u001b^e\u001b\\f",
            expected: "bdf",
        },
        { value: "\u001bPa\u0007b", expected: "Pa\u0007b" },
    ])("handles $value", ({ value, expected }) => {
        expect(stripAnsi(value)).toBe(expected);
    });

    it("finishes a long run of unfinished escapes quickly", () => {
        const start = performance.now();
        expect(stripAnsi("\u001b]".repeat(50_000) + "x")).toContain("x");
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
