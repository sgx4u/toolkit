import { describe, expect, it } from "vitest";
import { indent } from "./indent.js";

describe("indent", () => {
    it("prefixes non-empty lines", () => {
        expect(indent({ text: "a\n\nb" })).toBe(" a\n\n b");
        expect(indent({ text: "a", count: 2, character: "." })).toBe("..a");
        expect(indent("a\n\nb")).toBe(" a\n\n b");
        expect(indent({ text: "a", count: -1 })).toBe("a");
        expect(indent({ text: "a", count: 2.9 })).toBe("  a");
        expect(indent({ text: "a", count: Number.NaN })).toBe("a");
        expect(indent({ text: "a", character: "" })).toBe("a");
        expect(indent({ text: "a", character: "x".repeat(1_000_001) })).toBe(
            "a",
        );
        expect(indent({ text: "" })).toBe("");
    });

    it.each([
        { input: { text: "👨‍👩‍👧" }, expected: " 👨\u200d👩\u200d👧" },
        { input: { text: "e\u0301" }, expected: " e\u0301" },
        { input: { text: "\uD800" }, expected: " \uD800" },
        { input: { text: "مرحبا" }, expected: " مرحبا" },
        { input: { text: "你好" }, expected: " 你好" },
        {
            input: { text: "a\r\n\r\nb", count: 2 },
            expected: "  a\r\n\r\n  b",
        },
        { input: { text: "a\rb", count: 1 }, expected: " a\r b" },
        { input: { text: "\n\na\n", count: 1 }, expected: "\n\n a\n" },
    ])("returns the exact result for a case", ({ input, expected }) => {
        expect(indent(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "a\nb",
            count: 1,
            character: " ",
        });
        expect(indent(input)).toBe(" a\n b");
        expect(input).toEqual({ text: "a\nb", count: 1, character: " " });
    });

    it("keeps the prefixes of all lines within the bound", () => {
        expect(indent({ text: "a", count: 2_000_000 }).length).toBe(1_000_001);
        const lines = "a\n".repeat(1000);
        const result = indent({ text: lines, count: 1_000_000 });
        expect(result.length).toBe(1000 * 1000 + lines.length);
        expect(result.startsWith(" ".repeat(1000) + "a\n")).toBe(true);
        expect(indent({ text: "a\nb", count: 3, character: "ab" })).toBe(
            "abababa\nabababb",
        );
    });

    it("finishes a long block quickly", () => {
        const start = performance.now();
        expect(indent("a\n".repeat(50_000)).startsWith(" a\n")).toBe(true);
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it("returns the text for an empty character and an endless count", () => {
        expect(
            indent({
                text: "a",
                character: "",
                count: Number.POSITIVE_INFINITY,
            }),
        ).toBe("a");
        expect(indent({ text: "", count: Number.POSITIVE_INFINITY })).toBe("");
    });
});
