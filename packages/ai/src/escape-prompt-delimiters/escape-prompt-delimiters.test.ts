import { describe, expect, it } from "vitest";
import { escapePromptDelimiters } from "./escape-prompt-delimiters.js";

describe("escapePromptDelimiters", () => {
    it("escapes tags and fences and leaves the rest", () => {
        expect(escapePromptDelimiters("``` <system> a < b `x`")).toBe(
            "&#96;&#96;&#96; &lt;system> a < b `x`",
        );
        expect(escapePromptDelimiters("~~~~")).toBe("&#126;".repeat(4));
        expect(escapePromptDelimiters("")).toBe("");
    });
});
