import { describe, expect, it } from "vitest";
import { parseMarkdownBlocks } from "./markdown-blocks.util.js";

describe("parseMarkdownBlocks", () => {
    /** Lists the kind of each block of a document. */
    const listKinds = (markdown: string): string[] =>
        parseMarkdownBlocks(markdown).map((block) => block.kind);

    it("reads a table indented by up to three spaces, and one indented further as text", () => {
        const rows = ["| a | b |", "| --- | --- |", "| 1 | 2 |"];
        const indent = (prefix: string): string =>
            rows.map((row) => prefix + row).join("\n");

        expect(listKinds(indent("   "))).toEqual(["table"]);
        expect(listKinds(indent("    "))).toEqual(["text"]);
        expect(listKinds(indent("\t"))).toEqual(["text"]);
    });

    it("reads a separator row indented by four spaces as text", () => {
        expect(listKinds("a | b\n    - | -\n")).toEqual(["text"]);
        expect(listKinds("a | b\n   - | -\n")).toEqual(["table"]);
    });

    it("reads a heading and a separator row with a long run of tabs in linear time", () => {
        const tabs = "\t".repeat(50_000);
        const started = performance.now();

        expect(listKinds(`# a${tabs}b\n`)).toEqual(["heading"]);
        expect(listKinds(`a | b\n-${tabs}|${tabs}x\n`)).toEqual(["text"]);
        expect(performance.now() - started).toBeLessThan(1000);
    });

    it("ends a table at a row indented by four spaces", () => {
        expect(
            listKinds("| a | b |\n| --- | --- |\n| 1 | 2 |\n    | 3 | 4 |"),
        ).toEqual(["table", "text"]);
    });

    it("reads an underlined heading whose title is indented by up to three spaces, and one indented further as text", () => {
        expect(listKinds("   Title\n=====")).toEqual(["heading"]);
        expect(listKinds("    Title\n=====")).toEqual(["text"]);
        expect(listKinds("\tTitle\n=====")).toEqual(["text"]);
    });

    it("starts a table right after a line of text, without a blank line", () => {
        const markdown =
            "Intro paragraph.\n| a | b |\n| --- | --- |\n| 1 | 2 |";

        expect(
            parseMarkdownBlocks(markdown).map((block) => [
                block.kind,
                markdown.slice(block.start, block.end),
            ]),
        ).toEqual([
            ["text", "Intro paragraph.\n"],
            ["table", "| a | b |\n| --- | --- |\n| 1 | 2 |"],
        ]);
    });

    it("keeps a line with a pipe in the text when no separator row follows it", () => {
        const markdown = "Intro paragraph.\na | b\nmore text";

        expect(
            parseMarkdownBlocks(markdown).map((block) => block.kind),
        ).toEqual(["text"]);
    });

    describe("the document", () => {
        it("gives no block for an empty document", () => {
            expect(parseMarkdownBlocks("")).toEqual([]);
        });

        it("gives no block for a document of only blank lines", () => {
            expect(parseMarkdownBlocks("\n  \n\t\n")).toEqual([]);
        });

        it("starts the first block after the blank lines before it", () => {
            expect(parseMarkdownBlocks("\n\nabc")).toEqual([
                { kind: "text", start: 2, end: 5 },
            ]);
        });

        it("ends each block where the next starts and the last at the end of the document", () => {
            expect(parseMarkdownBlocks("# T\n\nbody\n\n")).toEqual([
                { kind: "heading", start: 0, end: 5, level: 1, title: "T" },
                { kind: "text", start: 5, end: 11 },
            ]);
        });

        it("reads \\r\\n line breaks", () => {
            expect(parseMarkdownBlocks("# T\r\n\r\npara\r\nmore\r\n")).toEqual([
                { kind: "heading", start: 0, end: 7, level: 1, title: "T" },
                { kind: "text", start: 7, end: 19 },
            ]);
        });
    });

    describe("text", () => {
        it("reads a single line without a line break", () => {
            expect(parseMarkdownBlocks("abc")).toEqual([
                { kind: "text", start: 0, end: 3 },
            ]);
        });

        it("stops at a blank line", () => {
            expect(parseMarkdownBlocks("a\nb\n\nc")).toEqual([
                { kind: "text", start: 0, end: 5 },
                { kind: "text", start: 5, end: 6 },
            ]);
        });

        it("treats a line of only spaces as a blank line", () => {
            expect(parseMarkdownBlocks("a\n   \nb")).toEqual([
                { kind: "text", start: 0, end: 6 },
                { kind: "text", start: 6, end: 7 },
            ]);
        });

        it("stops at a fence", () => {
            expect(parseMarkdownBlocks("para\n```\ncode\n```")).toEqual([
                { kind: "text", start: 0, end: 5 },
                {
                    kind: "fence",
                    start: 5,
                    end: 17,
                    bodyStart: 9,
                    bodyEnd: 14,
                    closing: "```",
                },
            ]);
        });

        it("stops at a # heading", () => {
            expect(parseMarkdownBlocks("para\n# Head")).toEqual([
                { kind: "text", start: 0, end: 5 },
                { kind: "heading", start: 5, end: 11, level: 1, title: "Head" },
            ]);
        });

        it("keeps a thematic break line inside the text before it", () => {
            expect(parseMarkdownBlocks("a\nb\n===")).toEqual([
                { kind: "text", start: 0, end: 7 },
            ]);
        });

        it("reads a # without a space after it as text", () => {
            expect(parseMarkdownBlocks("#hashtag")).toEqual([
                { kind: "text", start: 0, end: 8 },
            ]);
        });

        it("reads seven # marks as text", () => {
            expect(parseMarkdownBlocks("####### seven")).toEqual([
                { kind: "text", start: 0, end: 13 },
            ]);
        });

        it("reads a line with a pipe that is not followed by a separator row as text", () => {
            expect(parseMarkdownBlocks("a | b\nc | d")).toEqual([
                { kind: "text", start: 0, end: 11 },
            ]);
        });

        it("reads a line followed by a separator row without a pipe as text", () => {
            expect(parseMarkdownBlocks("a\n--- | ---")).toEqual([
                { kind: "text", start: 0, end: 11 },
            ]);
        });

        it("reads a line underlined by four spaces and a marker as text", () => {
            expect(parseMarkdownBlocks("Title\n    ===")).toEqual([
                { kind: "text", start: 0, end: 13 },
            ]);
        });
    });

    describe("headings", () => {
        it.each([1, 2, 3, 4, 5, 6])(
            "reads a level %i # heading with its title",
            (level) => {
                const markdown = `${"#".repeat(level)} Title`;

                expect(parseMarkdownBlocks(markdown)).toEqual([
                    {
                        kind: "heading",
                        start: 0,
                        end: markdown.length,
                        level,
                        title: "Title",
                    },
                ]);
            },
        );

        it("strips trailing # marks and spaces from the title", () => {
            expect(parseMarkdownBlocks("## Title ###   ")).toEqual([
                {
                    kind: "heading",
                    start: 0,
                    end: 15,
                    level: 2,
                    title: "Title",
                },
            ]);
        });

        it("keeps a # that is part of a word at the end of the title", () => {
            expect(parseMarkdownBlocks("# C#")).toEqual([
                { kind: "heading", start: 0, end: 4, level: 1, title: "C#" },
            ]);
        });

        it("reads a heading indented by up to three spaces", () => {
            expect(parseMarkdownBlocks("   # Title")).toEqual([
                {
                    kind: "heading",
                    start: 0,
                    end: 10,
                    level: 1,
                    title: "Title",
                },
            ]);
        });

        it("reads a line underlined with = as a level 1 heading", () => {
            expect(parseMarkdownBlocks("Title\n=====")).toEqual([
                {
                    kind: "heading",
                    start: 0,
                    end: 11,
                    level: 1,
                    title: "Title",
                },
            ]);
        });

        it("reads a line underlined with - as a level 2 heading", () => {
            expect(parseMarkdownBlocks("Title\n---")).toEqual([
                { kind: "heading", start: 0, end: 9, level: 2, title: "Title" },
            ]);
        });

        it("trims the title and the underline of an underlined heading", () => {
            expect(parseMarkdownBlocks("  Title  \n-  \n\nbody")).toEqual([
                {
                    kind: "heading",
                    start: 0,
                    end: 15,
                    level: 2,
                    title: "Title",
                },
                { kind: "text", start: 15, end: 19 },
            ]);
        });

        it("reads a line with a pipe followed by a pipe-less underline as a heading", () => {
            expect(parseMarkdownBlocks("a | b\n---")).toEqual([
                { kind: "heading", start: 0, end: 9, level: 2, title: "a | b" },
            ]);
        });
    });

    describe("fences", () => {
        it("reads a backtick fence with its body and closing marker", () => {
            expect(parseMarkdownBlocks("```js\nconst a = 1;\n```")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 22,
                    bodyStart: 6,
                    bodyEnd: 19,
                    closing: "```",
                },
            ]);
        });

        it("reads a tilde fence", () => {
            expect(parseMarkdownBlocks("~~~\ncode\n~~~")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 12,
                    bodyStart: 4,
                    bodyEnd: 9,
                    closing: "~~~",
                },
            ]);
        });

        it("closes a fence with a longer marker and trailing spaces", () => {
            expect(parseMarkdownBlocks("```\ncode\n`````  \nafter")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 17,
                    bodyStart: 4,
                    bodyEnd: 9,
                    closing: "```",
                },
                { kind: "text", start: 17, end: 22 },
            ]);
        });

        it("does not close a fence with a shorter marker", () => {
            expect(parseMarkdownBlocks("````\na\n```\nb\n````")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 17,
                    bodyStart: 5,
                    bodyEnd: 13,
                    closing: "````",
                },
            ]);
        });

        it("does not close a fence with a different marker", () => {
            expect(parseMarkdownBlocks("```\n~~~\ncode\n```")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 16,
                    bodyStart: 4,
                    bodyEnd: 13,
                    closing: "```",
                },
            ]);
        });

        it("does not close a fence with a marker followed by text", () => {
            expect(parseMarkdownBlocks("```\na\n``` js\nb\n```")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 18,
                    bodyStart: 4,
                    bodyEnd: 15,
                    closing: "```",
                },
            ]);
        });

        it("does not close a fence with a marker indented by four spaces", () => {
            expect(parseMarkdownBlocks("```\na\n    ```\nb\n```")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 19,
                    bodyStart: 4,
                    bodyEnd: 16,
                    closing: "```",
                },
            ]);
        });

        it("runs an unclosed fence to the end of the document", () => {
            expect(parseMarkdownBlocks("```\ncode\nmore")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 13,
                    bodyStart: 4,
                    bodyEnd: 13,
                    closing: "```",
                },
            ]);
        });

        it("reads an opening line alone as an unclosed fence with an empty body", () => {
            expect(parseMarkdownBlocks("```")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 3,
                    bodyStart: 3,
                    bodyEnd: 3,
                    closing: "```",
                },
            ]);
        });

        it("reads a closed fence with no lines as an empty body", () => {
            expect(parseMarkdownBlocks("```\n```")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 7,
                    bodyStart: 4,
                    bodyEnd: 4,
                    closing: "```",
                },
            ]);
        });

        it("reads a fence indented by three spaces", () => {
            expect(parseMarkdownBlocks("   ```\ncode\n   ```")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 18,
                    bodyStart: 7,
                    bodyEnd: 12,
                    closing: "```",
                },
            ]);
        });

        it("reads a fence indented by four spaces as text", () => {
            expect(parseMarkdownBlocks("    ```\ncode\n    ```")).toEqual([
                { kind: "text", start: 0, end: 20 },
            ]);
        });

        it("reads a fence with \\r\\n line breaks", () => {
            expect(parseMarkdownBlocks("```\r\ncode\r\n```\r\n")).toEqual([
                {
                    kind: "fence",
                    start: 0,
                    end: 16,
                    bodyStart: 5,
                    bodyEnd: 11,
                    closing: "```",
                },
            ]);
        });
    });

    describe("tables", () => {
        it("reads a table with outer pipes and its body rows", () => {
            expect(
                parseMarkdownBlocks(
                    "| a | b |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |",
                ),
            ).toEqual([
                {
                    kind: "table",
                    start: 0,
                    end: 43,
                    bodyStart: 24,
                    bodyEnd: 43,
                },
            ]);
        });

        it("reads a table without outer pipes", () => {
            expect(parseMarkdownBlocks("a | b\n--- | ---\n1 | 2")).toEqual([
                {
                    kind: "table",
                    start: 0,
                    end: 21,
                    bodyStart: 16,
                    bodyEnd: 21,
                },
            ]);
        });

        it("reads a separator row with alignment colons", () => {
            expect(
                parseMarkdownBlocks(
                    "a | b | c\n:--- | :---: | ---:\n1 | 2 | 3",
                ),
            ).toEqual([
                {
                    kind: "table",
                    start: 0,
                    end: 39,
                    bodyStart: 30,
                    bodyEnd: 39,
                },
            ]);
        });

        it("reads a table with a header and separator row only", () => {
            expect(parseMarkdownBlocks("a | b\n--- | ---")).toEqual([
                {
                    kind: "table",
                    start: 0,
                    end: 15,
                    bodyStart: 15,
                    bodyEnd: 15,
                },
            ]);
        });

        it("ends a table at a blank line and gives the blank lines to the table", () => {
            expect(
                parseMarkdownBlocks("a | b\n--- | ---\n1 | 2\n\nafter"),
            ).toEqual([
                {
                    kind: "table",
                    start: 0,
                    end: 23,
                    bodyStart: 16,
                    bodyEnd: 22,
                },
                { kind: "text", start: 23, end: 28 },
            ]);
        });

        it("ends a table at a line without a pipe", () => {
            expect(
                parseMarkdownBlocks("a | b\n--- | ---\n1 | 2\nplain"),
            ).toEqual([
                {
                    kind: "table",
                    start: 0,
                    end: 22,
                    bodyStart: 16,
                    bodyEnd: 22,
                },
                { kind: "text", start: 22, end: 27 },
            ]);
        });

        it("reads a table with \\r\\n line breaks", () => {
            expect(
                parseMarkdownBlocks("a | b\r\n--- | ---\r\n1 | 2\r\n"),
            ).toEqual([
                {
                    kind: "table",
                    start: 0,
                    end: 25,
                    bodyStart: 18,
                    bodyEnd: 25,
                },
            ]);
        });
    });

    it("reads a lone \\r as a line break", () => {
        expect(
            parseMarkdownBlocks("# Title\rBody one.\r\rBody two.").map(
                ({ kind, start }) => [kind, start],
            ),
        ).toEqual([
            ["heading", 0],
            ["text", 8],
            ["text", 19],
        ]);
    });
});

describe("parseMarkdownBlocks with an HTML comment", () => {
    const listTitles = (markdown: string) =>
        parseMarkdownBlocks(markdown).flatMap((block) => block.title ?? []);

    it("reads no block inside a comment", () => {
        const markdown = "# A\n\n<!--\n# Old\n\n```\n-->\n\nText\n\n# B\n";

        expect(listTitles(markdown)).toEqual(["A", "B"]);
    });

    it("reads a comment inside a paragraph to its end", () => {
        expect(listTitles("Text\n<!-- note\n# Old\n-->\n# B")).toEqual(["B"]);
    });

    it("ends a comment on its own line", () => {
        expect(listTitles("<!-- note -->\n# A\n<!-->\n# B")).toEqual([
            "A",
            "B",
        ]);
    });

    it("runs a comment without an end to the end of the document", () => {
        expect(listTitles("# A\n<!--\n\n# Old")).toEqual(["A"]);
    });
});

describe("parseMarkdownBlocks with HTML before a line of dashes", () => {
    it.each([
        "<!-- x -->",
        "<!--\n-->",
        "<div>",
        "</div>",
        '<h1 align="center">Title</h1>',
        "<br />",
        '<img src="logo.png" alt="Logo">',
        "<pre>x</pre>",
        "<!DOCTYPE html>",
    ])("reads %s as no heading", (line) => {
        expect(
            parseMarkdownBlocks(`${line}\n---\n\nBody`).map(
                (block) => block.kind,
            ),
        ).toEqual(["text", "text"]);
    });

    it.each(["<em>Title</em>", "<https://example.com>", "a <br>", "<Titles"])(
        "reads %s as a heading",
        (line) => {
            expect(parseMarkdownBlocks(`${line}\n---`)).toMatchObject([
                { kind: "heading", title: line },
            ]);
        },
    );
});
