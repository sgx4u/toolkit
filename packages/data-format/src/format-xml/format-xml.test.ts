import { describe, expect, it } from "vitest";
import { formatXml, parseXml } from "../index.js";
import type { XmlElementNodeType, XmlNodeType } from "../index.js";

function element(
    name: string,
    children: XmlNodeType[] = [],
    attributes: Record<string, string> = {},
): XmlElementNodeType {
    return { type: "element", name, attributes, children };
}

function text(value: string): XmlNodeType {
    return { type: "text", text: value };
}

const sitemap = element(
    "urlset",
    [element("url", [element("loc", [text("https://a.com/?b=1&c=2")])])],
    { xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9" },
);

describe("formatXml", () => {
    it("writes an indented document with a declaration", () => {
        expect(formatXml({ element: sitemap })).toBe(
            [
                '<?xml version="1.0" encoding="UTF-8"?>',
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
                "  <url>",
                "    <loc>https://a.com/?b=1&amp;c=2</loc>",
                "  </url>",
                "</urlset>",
            ].join("\n"),
        );
    });

    it("writes one line with an indent of 0", () => {
        const tree = element("a", [element("b")]);
        expect(formatXml({ element: tree, indent: 0 })).toBe(
            '<?xml version="1.0" encoding="UTF-8"?><a><b/></a>',
        );
        expect(
            formatXml({ element: tree, indent: 4, declaration: false }),
        ).toBe("<a>\n    <b/>\n</a>");
    });

    it("adds no spaces inside an element with text", () => {
        const tree = element("p", [text("a "), element("b", [element("i")])]);
        expect(formatXml({ element: tree, declaration: false })).toBe(
            "<p>a <b><i/></b></p>",
        );
        const preserved = element("p", [element("b")], {
            "xml:space": "preserve",
        });
        expect(formatXml({ element: preserved, declaration: false })).toBe(
            '<p xml:space="preserve"><b/></p>',
        );
    });

    it("escapes what a reader would change", () => {
        const tree = element("a", [text("<]]>&\r\n")], {
            x: "\"<>&\t\r\n'",
        });
        const xml = formatXml({ element: tree, declaration: false });
        expect(xml).toBe(
            '<a x="&quot;&lt;&gt;&amp;&#9;&#13;&#10;\'">&lt;]]&gt;&amp;&#13;\n</a>',
        );
        expect(parseXml(xml)).toEqual(tree);
    });

    it("keeps spaces between elements that are text", () => {
        const tree = element("a", [element("b"), text("\n "), element("b")]);
        const xml = formatXml({ element: tree });
        expect(xml).toContain("<b/>&#10; <b/>");
        expect(parseXml(xml)).toEqual(tree);
    });

    it("joins text nodes and leaves out empty ones", () => {
        expect(
            formatXml({
                element: element("a", [text("x"), text(""), text("y")]),
                declaration: false,
            }),
        ).toBe("<a>xy</a>");
        expect(
            formatXml({
                element: element("a", [text("")]),
                declaration: false,
            }),
        ).toBe("<a/>");
    });

    it("writes comments", () => {
        const tree = element("a", [{ type: "comment", text: "-> <x>" }]);
        expect(parseXml(formatXml({ element: tree }))).toEqual(tree);
    });

    it("throws for a name that is not an XML name", () => {
        for (const name of ["", "1a", "a b", "a>", "-a"]) {
            expect(() => formatXml({ element: element(name) })).toThrow(
                new RangeError(
                    `formatXml: element name must be an XML name, received ${JSON.stringify(name)}`,
                ),
            );
            expect(() =>
                formatXml({ element: element("a", [], { [name]: "" }) }),
            ).toThrow("formatXml: attribute name must be an XML name");
        }
    });

    it("throws for a character XML cannot hold", () => {
        expect(() =>
            formatXml({ element: element("a", [text("\u0000")]) }),
        ).toThrow(
            "formatXml: text must be only characters XML 1.0 can hold, received U+0000",
        );
        expect(() =>
            formatXml({ element: element("a", [], { x: "\uD800" }) }),
        ).toThrow(RangeError);
        expect(() =>
            formatXml({
                element: element("a", [{ type: "comment", text: "\u000B" }]),
            }),
        ).toThrow(RangeError);
    });

    it("throws for a comment that cannot be written", () => {
        for (const comment of ["a--b", "a-", "a\rb"]) {
            expect(() =>
                formatXml({
                    element: element("a", [{ type: "comment", text: comment }]),
                }),
            ).toThrow("formatXml: comment must be free of");
        }
    });

    it("throws for a tree deeper than parseXml reads", () => {
        let tree = element("a");
        for (let depth = 1; depth < 500; depth += 1) {
            tree = element("a", [tree]);
        }
        expect(parseXml(formatXml({ element: tree }))).toEqual(tree);
        expect(() => formatXml({ element: element("a", [tree]) })).toThrow(
            "formatXml: element must be at most 500 elements deep",
        );
        const loop = element("a");
        loop.children.push(loop);
        expect(() => formatXml({ element: loop })).toThrow(RangeError);
    });

    it("indents by up to 16 spaces", () => {
        expect(
            formatXml({
                element: element("a", [element("b")]),
                indent: 16,
                declaration: false,
            }),
        ).toContain(`\n${" ".repeat(16)}<b/>`);
    });

    it("throws for a bad indent", () => {
        for (const indent of [-1, 1.5, 17, Number.NaN]) {
            expect(() => formatXml({ element: sitemap, indent })).toThrow(
                `formatXml: indent must be a whole number from 0 to 16, received ${String(indent)}`,
            );
        }
    });
});
