import { describe, expect, it } from "vitest";
import {
    formatTypeText,
    MAXIMUM_TYPE_TEXT_LENGTH,
} from "./format-type-text.js";

describe("formatTypeText", () => {
    it("drops import() qualifiers in single or double quotes", () => {
        expect(
            formatTypeText(
                `Promise<import("/repo/src/a").Bookmark[]> | import('b').Page<string>`,
            ),
        ).toBe("Promise<Bookmark[]> | Page<string>");
    });

    it("writes a bare import() as the quoted module path", () => {
        expect(formatTypeText(`typeof import("./search")`)).toBe(
            `typeof "./search"`,
        );
    });

    it("collapses whitespace and trims", () => {
        expect(
            formatTypeText("{\n    id: string;\n    tags: string[];\n}  "),
        ).toBe("{ id: string; tags: string[]; }");
    });

    it("keeps text of exactly 160 characters", () => {
        const text = "a".repeat(MAXIMUM_TYPE_TEXT_LENGTH);
        expect(formatTypeText(text)).toBe(text);
    });

    it("cuts longer text to 160 characters ending in …", () => {
        const formatted = formatTypeText("b".repeat(200));
        expect(formatted).toHaveLength(MAXIMUM_TYPE_TEXT_LENGTH);
        expect(formatted).toBe(`${"b".repeat(159)}…`);
    });

    it("does not cut a character in two when the cut falls inside it", () => {
        const formatted = formatTypeText(`${"b".repeat(158)}😀cc`);
        expect(formatted).toBe(`${"b".repeat(158)}…`);
        expect(formatTypeText(`${"b".repeat(157)}😀cc`)).toBe(
            `${"b".repeat(157)}😀…`,
        );
    });
});
