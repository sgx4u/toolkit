import { describe, expect, it } from "vitest";
import { unescapeHtmlEntities } from "../unescape-html-entities/unescape-html-entities.js";
import { escapeHtmlEntities } from "./escape-html-entities.js";

describe("escapeHtmlEntities", () => {
    it("uses a named entity at each level", () => {
        expect(escapeHtmlEntities("<")).toBe("&lt;");
        expect(escapeHtmlEntities({ text: "'", level: "xml" })).toBe("&apos;");
        expect(escapeHtmlEntities({ text: "'", level: "html4" })).toBe("&#39;");
        expect(escapeHtmlEntities("é")).toBe("&eacute;");
        expect(unescapeHtmlEntities(escapeHtmlEntities("&"))).toBe("&");
    });

    it("keeps ASCII text that is not markup and copies combining marks", () => {
        const text =
            "Price: $5.00 (50% off)!\n\t[a]_b*c`d{e}|f\\g^h/i;j,k+l=m?";
        expect(escapeHtmlEntities(text)).toBe(text);
        expect(escapeHtmlEntities({ text, level: "html4" })).toBe(text);
        expect(escapeHtmlEntities("")).toBe("");
        expect(escapeHtmlEntities("👨‍👩‍👧")).toBe("👨&zwj;👩&zwj;👧");
        expect(escapeHtmlEntities("e\u0301")).toBe("e\u0301");
        expect(escapeHtmlEntities("a\r\nb")).toBe("a\r\nb");
        expect(escapeHtmlEntities("\uD800")).toBe("\uD800");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "<", level: "xml" as const });
        expect(escapeHtmlEntities(input)).toBe("&lt;");
        expect(input).toEqual({ text: "<", level: "xml" });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(
            escapeHtmlEntities("&".repeat(100_000)).startsWith("&amp;"),
        ).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
