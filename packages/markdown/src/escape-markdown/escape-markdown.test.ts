import { describe, expect, it } from "vitest";
import { escapeMarkdown } from "./escape-markdown.js";

describe("escapeMarkdown", () => {
    it("escapes markup punctuation", () => {
        expect(escapeMarkdown("*hi*")).toBe("\\*hi\\*");
        expect(escapeMarkdown("a_b")).toBe("a\\_b");
    });

    it("rewrites a leading indent that would become a code block", () => {
        expect(escapeMarkdown("    code")).toBe("&#32;   code");
        expect(escapeMarkdown("   code")).toBe("   code");
        expect(escapeMarkdown("\tcode")).toBe("&#9;code");
        expect(escapeMarkdown(" \tcode")).toBe("&#32;\tcode");
        expect(escapeMarkdown("a\n    b\n  c\n\td")).toBe(
            "a\n&#32;   b\n  c\n&#9;d",
        );
        expect(escapeMarkdown("a\r\n    b\r    c")).toBe(
            "a\r\n&#32;   b\r&#32;   c",
        );
        expect(escapeMarkdown("a    b")).toBe("a    b");
        expect(escapeMarkdown("    *x*")).toBe("&#32;   \\*x\\*");
        expect(escapeMarkdown("   ")).toBe("   ");
        expect(escapeMarkdown("    ")).toBe("&#32;   ");
    });

    it("copies unicode text", () => {
        expect(escapeMarkdown("")).toBe("");
        expect(escapeMarkdown("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(escapeMarkdown("e\u0301")).toBe("e\u0301");
        expect(escapeMarkdown("\uD800")).toBe("\uD800");
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(escapeMarkdown("*".repeat(100_000)).startsWith("\\*")).toBe(
            true,
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
