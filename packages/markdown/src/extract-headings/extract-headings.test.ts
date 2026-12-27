import { describe, expect, it } from "vitest";
import { extractHeadings } from "./extract-headings.js";

describe("extractHeadings", () => {
    it("reads ATX and setext headings as plain text", () => {
        expect(extractHeadings("# Hello **world**")).toEqual([
            { level: 1, text: "Hello world", anchor: "hello-world" },
        ]);
        expect(extractHeadings("Title\n=====")).toEqual([
            { level: 1, text: "Title", anchor: "title" },
        ]);
        expect(extractHeadings("Title\n-----")).toEqual([
            { level: 2, text: "Title", anchor: "title" },
        ]);
        expect(extractHeadings("## Closed ##")).toEqual([
            { level: 2, text: "Closed", anchor: "closed" },
        ]);
    });

    it("skips fences, indented code and HTML blocks", () => {
        expect(extractHeadings("```\n# not a heading\n```")).toEqual([]);
        expect(extractHeadings("    # indented")).toEqual([]);
        expect(extractHeadings("<!--\n# hidden\n-->\n# Visible")).toEqual([
            { level: 1, text: "Visible", anchor: "visible" },
        ]);
        expect(extractHeadings("<div>\n# hidden\n</div>\n\n# Visible")).toEqual(
            [{ level: 1, text: "Visible", anchor: "visible" }],
        );
    });

    it("makes GitHub anchors unique without colliding", () => {
        expect(
            extractHeadings("# Hello\n# Hello\n# Hello-1").map(
                (heading) => heading.anchor,
            ),
        ).toEqual(["hello", "hello-1", "hello-1-1"]);
        expect(
            extractHeadings("# Hello-1\n# Hello\n# Hello").map(
                (heading) => heading.anchor,
            ),
        ).toEqual(["hello-1", "hello", "hello-2"]);
        expect(extractHeadings("# Hello, World!")[0]?.anchor).toBe(
            "hello-world",
        );
    });

    it("tells a rule after a quote or a list from an underline", () => {
        expect(extractHeadings("- item\n---")).toEqual([]);
        expect(extractHeadings("> quote\n---")).toEqual([]);
        expect(extractHeadings("> quote\nmore\n---")).toEqual([]);
        expect(extractHeadings("1. item\nmore\n===")).toEqual([]);
        expect(extractHeadings("[a]: /b\n---")).toEqual([]);
        expect(extractHeadings("a\n\n---")).toEqual([]);
    });

    it("reads headings inside quotes and lists", () => {
        const read = (markdown: string): string[] =>
            extractHeadings(markdown).map(
                ({ level, text }) => `${String(level)} ${text}`,
            );
        expect(read("> # A\n> > B\n> > ---")).toEqual(["1 A", "2 B"]);
        expect(read("1. a\n\n   ## B\n\n       # code")).toEqual(["2 B"]);
        expect(read("- # A\n\tB\n\t===\n# C")).toEqual(["1 A", "1 B", "1 C"]);
        expect(read("- ```\n  # code\n# A")).toEqual(["1 A"]);
        expect(read("text\n2. not a list\n---")).toEqual([
            "2 text 2. not a list",
        ]);
    });

    it("reads a link definition only outside code", () => {
        expect(
            extractHeadings("# See [foo][bar]\n\n```\n[bar]: /url\n```"),
        ).toMatchObject([{ text: "See [foo][bar]" }]);
        expect(
            extractHeadings("# See [foo][bar]\n\n> [bar]: /url"),
        ).toMatchObject([{ text: "See foo" }]);
    });

    it("ends HTML blocks as CommonMark does", () => {
        const texts = (markdown: string): string[] =>
            extractHeadings(markdown).map((heading) => heading.text);
        expect(texts("<PRE>\n\n# a\n</Pre>\n# b")).toEqual(["b"]);
        expect(texts("text\n<div>\n# a\n\n# b")).toEqual(["b"]);
        expect(texts("<my-tag a='1'>\n# a\n\n# b")).toEqual(["b"]);
        expect(texts("text\n<my-tag>\n# a")).toEqual(["a"]);
        expect(texts("    <div>\n# a")).toEqual(["a"]);
        expect(texts("<!-- one line -->\n# a")).toEqual(["a"]);
    });

    it("skips front matter but not a rule at the start", () => {
        expect(
            extractHeadings("---\ntitle: x\n# note\n---\n# A"),
        ).toMatchObject([{ text: "A" }]);
        expect(
            extractHeadings("---\n# note\ntitle: x\n---\n# A"),
        ).toMatchObject([{ text: "A" }]);
        expect(extractHeadings("---\n\ntitle: x\n---\n# A")).toMatchObject([
            { text: "A" },
        ]);
        expect(
            extractHeadings("---\n  # note\ntitle: x\n---\n# A"),
        ).toMatchObject([{ text: "A" }]);
        expect(extractHeadings("---\n\n# A\n\nNote: x\n\n---")).toMatchObject([
            { text: "A" },
        ]);
        expect(extractHeadings("---\n\n# A\n\n---")).toMatchObject([
            { text: "A" },
        ]);
    });

    it("skips a byte order mark at the start", () => {
        expect(extractHeadings("\uFEFF# Title")).toMatchObject([
            { text: "Title" },
        ]);
    });

    it("makes the anchor from the whitespace as it is written", () => {
        expect(
            extractHeadings(
                "# A  B\n# C&nbsp;D\n#\tE\tF\t#\n# `G  H`\n# I - J",
            ),
        ).toEqual([
            { level: 1, text: "A B", anchor: "a--b" },
            { level: 1, text: "C D", anchor: "cd" },
            { level: 1, text: "E F", anchor: "ef" },
            { level: 1, text: "G H", anchor: "g--h" },
            { level: 1, text: "I - J", anchor: "i---j" },
        ]);
    });

    it("keeps the text of an image out of the anchor only", () => {
        expect(
            extractHeadings(
                "# Buy ![Icon](a.png)\n# [![x][y] go](/z)\n# !a [b](c)\n\n[y]: /u",
            ),
        ).toEqual([
            { level: 1, text: "Buy Icon", anchor: "buy-" },
            { level: 1, text: "x go", anchor: "-go" },
            { level: 1, text: "!a b", anchor: "a-b" },
        ]);
    });

    it("reads HTML and character references outside code", () => {
        expect(
            extractHeadings(
                "# Hello <em class='a'>world</em> &amp; &lt;b&gt;<!-- x -->\n" +
                    "# `<div>` &mdash; `&amp;` \\<i> 1 < 2\n# <https://a.b>",
            ),
        ).toEqual([
            { level: 1, text: "Hello world & <b>", anchor: "hello-world--b" },
            {
                level: 1,
                text: "<div> \u2014 &amp; <i> 1 < 2",
                anchor: "div--amp-i-1--2",
            },
            { level: 1, text: "https://a.b", anchor: "httpsab" },
        ]);
    });

    it("keeps what only starts like a character reference", () => {
        expect(extractHeadings("# a &notit; b")).toEqual([
            { level: 1, text: "a &notit; b", anchor: "a-notit-b" },
        ]);
    });

    it("drops what GitHub drops from an anchor", () => {
        expect(
            extractHeadings("# \u00BD a_b & c-d \u00C9t\u00E9"),
        ).toMatchObject([{ anchor: "-a_b--c-d-\u00E9t\u00E9" }]);
    });

    it("finishes hostile documents quickly", () => {
        const samples = [
            `# a${" #".repeat(50_000)}b`,
            `# a${" ".repeat(100_000)}b`,
            ">".repeat(100_000),
            "- ".repeat(50_000),
            `<a${" a".repeat(50_000)}`,
            `<a${" ".repeat(100_000)}`,
            "> a\n".repeat(25_000),
            "- a\n".repeat(25_000),
            "<!--\n".repeat(20_000),
            "* ".repeat(50_000) + "a",
            `a${"\n".repeat(100_000)}`,
            `# ${"<!--".repeat(25_000)}`,
            `# ${"<a b='".repeat(20_000)}`,
            `# ${"&a".repeat(50_000)}`,
        ];
        for (const sample of samples) {
            const started = Date.now();
            extractHeadings(sample);
            expect(Date.now() - started).toBeLessThan(3000);
        }
    });

    it("returns [] for empty text and finishes a hostile heading quickly", () => {
        expect(extractHeadings("")).toEqual([]);
        const markdown = `# ${"a".repeat(100_000)}`;
        const started = Date.now();
        expect(extractHeadings(markdown)).toHaveLength(1);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("extractHeadings blocks", () => {
    const texts = (markdown: string): string[] =>
        extractHeadings(markdown).map(({ text }) => text);

    it.each([
        ["[Note]: read this first\n---\n", ["[Note]: read this first"]],
        ['+++\n# Site settings\ndocs = "a"\n+++\n# Real\n', ["Real"]],
        ["- a\n\n      # code\n\n  # b", ["b"]],
    ])("reads the headings of %j", (markdown, expected) => {
        expect(texts(markdown)).toEqual(expected);
    });
});

describe("extractHeadings of bare addresses", () => {
    it("keeps the underscores of an address in the text and the anchor", () => {
        expect(extractHeadings("## https://a.com/m.html#o.__init__")).toEqual([
            {
                level: 2,
                text: "https://a.com/m.html#o.__init__",
                anchor: "httpsacommhtmlo__init__",
            },
        ]);
    });
});

describe("extractHeadings of a comment that holds the start of one", () => {
    it("leaves the whole comment out", () => {
        expect(extractHeadings("# A <!-- x <!-- y -->")).toEqual([
            { level: 1, text: "A", anchor: "a-" },
        ]);
    });
});

describe("extractHeadings with a lone mark in the text of a link", () => {
    it("leaves the marks around it out of the text and the anchor", () => {
        expect(extractHeadings("## _The [class_](u) field_")).toEqual([
            expect.objectContaining({
                text: "The class_ field",
                anchor: "the-class_-field",
            }),
        ]);
    });
});
