import { describe, expect, it } from "vitest";
import { extractMarkdownLinks } from "../extract-markdown-links/extract-markdown-links.js";
import { stripMarkdown } from "../strip-markdown/strip-markdown.js";
import { normalizeLinkLabel } from "./link-label.util.js";

describe("normalizeLinkLabel", () => {
    it("ignores case and extra whitespace", () => {
        expect(normalizeLinkLabel(" The \n Label ")).toBe("THE LABEL");
    });

    it("is the comparison of every reader", () => {
        const markdown = "[Straße]\n\n[STRASSE]: /u";

        expect(extractMarkdownLinks(markdown)).toHaveLength(1);
        expect(stripMarkdown(markdown)).toBe("Straße");
    });
});
