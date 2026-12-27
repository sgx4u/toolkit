import { describe, expect, it } from "vitest";
import { unescapeHtmlEntities } from "./unescape-html-entities.js";

describe("unescapeHtmlEntities", () => {
    it("reads the numbers 0x80 to 0x9F as the HTML standard lists them", () => {
        const codePoints = [
            0x20ac, 0x81, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6,
            0x2030, 0x160, 0x2039, 0x152, 0x8d, 0x17d, 0x8f, 0x90, 0x2018,
            0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x2dc, 0x2122,
            0x161, 0x203a, 0x153, 0x9d, 0x17e, 0x178,
        ];

        expect(
            codePoints.map((_, index) =>
                unescapeHtmlEntities(`&#${String(0x80 + index)};`).codePointAt(
                    0,
                ),
            ),
        ).toEqual(codePoints);
    });

    it("decodes names and numeric references", () => {
        expect(unescapeHtmlEntities("&amp;")).toBe("&");
        expect(unescapeHtmlEntities("&amp")).toBe("&");
        expect(unescapeHtmlEntities("&#60;")).toBe("<");
        expect(unescapeHtmlEntities("&#x3C;")).toBe("<");
        expect(unescapeHtmlEntities("&#60")).toBe("<");
        expect(unescapeHtmlEntities({ text: "&notit", level: "html5" })).toBe(
            "¬it",
        );
        expect(unescapeHtmlEntities({ text: "&auml;", level: "html5" })).toBe(
            "ä",
        );
        expect(unescapeHtmlEntities({ text: "&apos;", level: "html4" })).toBe(
            "&apos;",
        );
        expect(unescapeHtmlEntities("&#x80;&#0;")).toBe("€\uFFFD");
        expect(unescapeHtmlEntities("&#xAb;")).toBe("\u00ab");
        expect(unescapeHtmlEntities({ text: "'", level: "xml" })).toBe("'");
        expect(unescapeHtmlEntities({ text: "&lt;", level: "html4" })).toBe(
            "<",
        );
        expect(unescapeHtmlEntities("no entities")).toBe("no entities");
    });

    it("follows the HTML numeric and legacy rules", () => {
        expect(
            unescapeHtmlEntities({
                text: "&amp;&lt;&gt;&quot;&apos;",
                level: "xml",
            }),
        ).toBe(`&<>"'`);
        expect(unescapeHtmlEntities({ text: "&copy;", level: "xml" })).toBe(
            "&copy;",
        );
        expect(unescapeHtmlEntities("&copy;")).toBe("\u00a9");
        expect(unescapeHtmlEntities("&copy")).toBe("\u00a9");
        expect(unescapeHtmlEntities("&ampx")).toBe("&x");
        expect(unescapeHtmlEntities("&foo;")).toBe("&foo;");
        expect(unescapeHtmlEntities({ text: "&notit;", level: "html5" })).toBe(
            "¬it;",
        );
        expect(unescapeHtmlEntities({ text: "&copy", level: "xml" })).toBe(
            "&copy",
        );
        expect(unescapeHtmlEntities("&#xD800;")).toBe("\ufffd");
        expect(unescapeHtmlEntities("&#x10FFFF;")).toBe("\u{10ffff}");
        expect(unescapeHtmlEntities("&#x81;")).toBe("\u0081");
        expect(unescapeHtmlEntities("&#;")).toBe("&#;");
        expect(unescapeHtmlEntities("& &")).toBe("& &");
    });

    it("copies unicode text", () => {
        expect(unescapeHtmlEntities("")).toBe("");
        expect(unescapeHtmlEntities("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(unescapeHtmlEntities("e\u0301")).toBe("e\u0301");
        expect(unescapeHtmlEntities("a\r\nb")).toBe("a\r\nb");
        expect(unescapeHtmlEntities("\uD800")).toBe("\uD800");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "&amp;", level: "html5" as const });
        expect(unescapeHtmlEntities(input)).toBe("&");
        expect(input).toEqual({ text: "&amp;", level: "html5" });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(unescapeHtmlEntities("&".repeat(100_000))).toHaveLength(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
