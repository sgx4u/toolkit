import { describe, expect, it } from "vitest";
import {
    createCursor,
    isDocumentMark,
    refuse,
    skipToContent,
    YamlRefusal,
} from "./yaml-cursor.util.js";

describe("the YAML cursor", () => {
    it("skips to content and records its indentation", () => {
        const cursor = createCursor("\n# c\n\n  a", false);
        skipToContent(cursor);

        expect(cursor).toMatchObject({ line: 4, indent: 2 });
    });

    it("knows a document mark", () => {
        expect(isDocumentMark("--- a", 0)).toBe(true);
        expect(isDocumentMark("---a", 0)).toBe(false);
    });

    it("refuses with the line", () => {
        expect(() => refuse(createCursor("", false), "no")).toThrow(
            YamlRefusal,
        );
    });
});
