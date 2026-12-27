import { describe, expect, it } from "vitest";
import { convertMarkdownForChat } from "./convert-markdown-for-chat.js";
import type { ChatFormatType } from "./convert-markdown-for-chat.type.js";

/** Converts `markdown` to all three formats: Slack, Telegram, WhatsApp. */
function convertAll(markdown: string): [string, string, string] {
    const convert = (format: ChatFormatType): string =>
        convertMarkdownForChat({ markdown, format });

    return [convert("slack"), convert("telegram"), convert("whatsapp")];
}

describe("convertMarkdownForChat", () => {
    it.each([
        ["**bold** __also__", "*bold* *also*"],
        ["*it* _also_", "_it_ _also_"],
        ["~~gone~~ ~too~", "~gone~ ~too~"],
        ["***both***", "_*both*_"],
        ["**bold *and italic* text**", "*bold _and italic_ text*"],
        ["**a __b__ c**", "*a b c*"],
        ["*a _b_ c*", "_a b c_"],
        ["snake_case_name stays", "snake_case_name stays"],
        ["`**code**`", "`**code**`"],
        ["", ""],
        ["<!-- hidden -->", ""],
        ["---\ntitle: x\n---\nbody", "body"],
    ])("writes %j in Slack and WhatsApp as %j", (markdown, expected) => {
        const [slack, , whatsapp] = convertAll(markdown);
        expect(slack).toBe(expected);
        expect(whatsapp).toBe(expected);
    });

    it("writes snake_case and emphasis for Telegram", () => {
        expect(convertAll("**a_b** *c*")[1]).toBe("*a\\_b* _c_");
    });

    it("escapes text for Slack and Telegram", () => {
        expect(convertAll("a < b & c > d! (1.5) #2 \\*x\\*")).toEqual([
            "a &lt; b &amp; c &gt; d! (1.5) #2 *x*",
            "a < b & c \\> d\\! \\(1\\.5\\) \\#2 \\*x\\*",
            "a < b & c > d! (1.5) #2 *x*",
        ]);
        expect(convertAll("hi <!channel> <@U1> &amp; &copy;")[0]).toBe(
            "hi &lt;!channel&gt; &lt;@U1&gt; &amp; ©",
        );
        expect(convertAll("a &notit; b")[2]).toBe("a &notit; b");
    });

    it("leaves unpaired marks and backticks as escaped text", () => {
        expect(convertAll("2 * 3 ** 4 ` _a")[1]).toBe(
            "2 \\* 3 \\*\\* 4 \\` \\_a",
        );
    });

    it("escapes code for each format", () => {
        expect(convertAll("`a<b\\c.`")).toEqual([
            "`a&lt;b\\c.`",
            "`a<b\\\\c.`",
            "`a<b\\c.`",
        ]);
    });

    it("writes code blocks", () => {
        expect(convertAll("```ts\nif (a < b) {\n\n  go();\n}\n```")).toEqual([
            "```\nif (a &lt; b) {\n\n  go();\n}\n```",
            "```ts\nif (a < b) {\n\n  go();\n}\n```",
            "```\nif (a < b) {\n\n  go();\n}\n```",
        ]);
        expect(convertAll("text\n\n    indented")[2]).toBe(
            "text\n\n```\nindented\n```",
        );
        expect(convertAll("```\n```")[1]).toBe("");
    });

    it("writes links", () => {
        expect(
            convertAll("[the **log**](https://e.com/a_(1)?x=1&y=2 'T')"),
        ).toEqual([
            "<https://e.com/a_(1)?x=1&amp;y=2|the *log*>",
            "[the *log*](https://e.com/a_(1\\)?x=1&y=2)",
            "the *log* (https://e.com/a_(1)?x=1&y=2)",
        ]);
    });

    it("writes a label that is the address once", () => {
        expect(convertAll("[https://e.com](https://e.com) <a@e.com>")[2]).toBe(
            "https://e.com a@e.com",
        );
        expect(convertAll("<https://e.com/a.b>")).toEqual([
            "<https://e.com/a.b|https://e.com/a.b>",
            "[https://e\\.com/a\\.b](https://e.com/a.b)",
            "https://e.com/a.b",
        ]);
    });

    it("writes an address without a scheme after the text", () => {
        expect(convertAll("[top](#top) [x](!channel)")).toEqual([
            "top (#top) x (!channel)",
            "top \\(\\#top\\) x \\(\\!channel\\)",
            "top (#top) x (!channel)",
        ]);
    });

    it("writes images, badges and empty links", () => {
        expect(convertAll("![a cat](https://e.com/c.png)")[0]).toBe(
            "<https://e.com/c.png|a cat>",
        );
        expect(
            convertAll("[![ci](https://e.com/b.svg)](https://e.com/run)")[0],
        ).toBe("<https://e.com/run|ci>");
        expect(convertAll("![](https://e.com/c)")).toEqual([
            "<https://e.com/c|https://e.com/c>",
            "[https://e\\.com/c](https://e.com/c)",
            "https://e.com/c",
        ]);
    });

    it("writes only the text of a link without an address", () => {
        expect(convertAll("See [the file]() now")).toEqual(
            Array(3).fill("See the file now"),
        );
    });

    it("resolves reference links", () => {
        expect(
            convertAll("[a][r], [r] and [r][]\n\n[R]: https://e.com/r")[2],
        ).toBe(
            "a (https://e.com/r), r (https://e.com/r) and r (https://e.com/r)",
        );
    });

    it("makes headings bold without doubling", () => {
        expect(convertAll("# A **b** *c* `d`\n\nTwo\nlines\n===")[0]).toBe(
            "*A b _c_ `d`*\n\n*Two lines*",
        );
        expect(convertAll("#\n\ntext")[1]).toBe("text");
    });

    it("keeps nested lists and their numbers", () => {
        const markdown = "- a\n  - b\n\n    more\n1. c\n2. [x] d";
        expect(convertAll(markdown)).toEqual([
            "• a\n  • b\n\n    more\n1. c\n2. [x] d",
            "• a\n  • b\n\n    more\n1\\. c\n2\\. \\[x\\] d",
            "- a\n  - b\n\n    more\n1. c\n2. [x] d",
        ]);
    });

    it("keeps one quote mark", () => {
        expect(convertAll("> a\nlazy\n>\n> > - b\n\nc")).toEqual([
            "> a\n> lazy\n>\n> • b\n\nc",
            ">a\n>lazy\n>\n>• b\n\nc",
            "> a\n> lazy\n>\n> - b\n\nc",
        ]);
    });

    it("writes a code block in a list on its own", () => {
        expect(
            convertAll("- ```\n  x\n  ```\n- a\n\n  ```\n  y\n  ```")[0],
        ).toBe("•\n```\nx\n```\n• a\n\n```\ny\n```");
    });

    it("writes a table as an aligned code block", () => {
        const markdown =
            "| Test | Time |\n| --- | ---: |\n| **a** | 1 |\n| [log](https://e.com) | 20 |";
        const header = "Test                 Time";
        const rows = "a                       1\nlog (https://e.com)    20";
        expect(convertAll(markdown)[0]).toBe(
            `\`\`\`\n${header}\n-------------------  ----\n${rows}\n\`\`\``,
        );
        expect(convertAll("- | a |\n  | - |\n  | b |")[2]).toBe(
            "-\n```\na\n-\nb\n```",
        );
    });

    it("handles HTML", () => {
        expect(convertAll("a<br>b <sub>c</sub>")[0]).toBe(
            "a\nb &lt;sub&gt;c&lt;/sub&gt;",
        );
        expect(convertAll("<div>\n<!-- n -->x\n</div>")[2]).toBe(
            "<div>\nx\n</div>",
        );
    });

    it("leaves out rules and keeps CRLF text readable", () => {
        expect(convertAll("a  \r\nb\r\n\r\n---\r\n\r\nc")[0]).toBe("a\nb\n\nc");
    });

    it("keeps other languages and emoji", () => {
        expect(convertAll("**नमस्ते** *مرحبا* 👨‍👩‍👧")[0]).toBe("*नमस्ते* _مرحبا_ 👨‍👩‍👧");
    });
});

describe("convertMarkdownForChat of bare addresses", () => {
    it("keeps the markers of an address in each format", () => {
        expect(convertAll("https://a.com/pkg/__init__.py")).toEqual([
            "https://a.com/pkg/__init__.py",
            "https://a\\.com/pkg/\\_\\_init\\_\\_\\.py",
            "https://a.com/pkg/__init__.py",
        ]);
    });

    it("keeps them in a table cell", () => {
        expect(
            convertMarkdownForChat({
                markdown: "| a |\n| - |\n| www.a.com/__b__/ |",
                format: "slack",
            }),
        ).toContain("www.a.com/__b__/");
    });

    it("leaves out a comment in a table cell", () => {
        const table = "| Name | Note |\n|---|---|\n| a <!-- x --> | b |";
        for (const written of convertAll(table)) {
            expect(written).toBe("```\nName  Note\n----  ----\na     b\n```");
        }
    });

    it.each(["<!-- c -->", "```\n```"])(
        "keeps the empty line before a left out block %j",
        (block) => {
            expect(convertAll(`a\n\n${block}\nb`)[0]).toBe("a\n\nb");
        },
    );
});

describe("convertMarkdownForChat of touching styles", () => {
    it("writes a style that ends where it starts again as one", () => {
        const telegram = (markdown: string) =>
            convertMarkdownForChat({ markdown, format: "telegram" });

        expect(telegram("*a*_b_")).toBe("_ab_");
        expect(telegram("**a**__b__")).toBe("*ab*");
        expect(telegram("*a* *b*")).toBe("_a_ _b_");
        expect(telegram("*a***b**")).toBe("_a_*b*");
    });

    it.each(["slack", "telegram", "whatsapp"] as const)(
        "breaks the line at a <br> in an HTML block for %s",
        (format) => {
            const convert = (markdown: string): string =>
                convertMarkdownForChat({ markdown, format });

            expect(convert("Line one\n\n<br>\n\nLine two")).toBe(
                "Line one\n\nLine two",
            );
            expect(convert("<br />\ntext")).toBe("text");
            expect(convert("<div>a<BR/>b")).toContain("a\nb");
        },
    );
});

describe("convertMarkdownForChat after a short comment", () => {
    it.each(["<!-->", "<!--->"])("reads %s as a whole comment", (comment) => {
        expect(
            convertMarkdownForChat({
                markdown: `x ${comment} **a** -->`,
                format: "whatsapp",
            }),
        ).toBe("x  *a* -->");
    });
});

describe("convertMarkdownForChat with a very wide cell over many rows", () => {
    it("writes the table without padding", () => {
        const wide = "x".repeat(50_000);
        const markdown = `a|b\n-|-\n${wide}|z\n${"y|z\n".repeat(20_000)}`;
        const lines = convertMarkdownForChat({
            markdown,
            format: "slack",
        }).split("\n");
        expect(lines.slice(0, 4)).toEqual([
            "```",
            "a  b",
            `${wide}  z`,
            "y  z",
        ]);
    });
});

describe("convertMarkdownForChat limits", () => {
    it("drops the list indent of further lines once it is too much", () => {
        const markdown = `${"123456789. ".repeat(50)}a\n${"a\n".repeat(500)}`;
        const written = convertMarkdownForChat({ markdown, format: "slack" });

        expect(written.length).toBeLessThan(2000);
    });

    it.each([
        ["*<!-- c -->*[", "\\["],
        ["**<!-- c -->** a", " a"],
        ["*~~<!-- c -->~~* a", " a"],
    ])("leaves out the style around nothing in %j", (markdown, expected) => {
        expect(convertMarkdownForChat({ markdown, format: "telegram" })).toBe(
            expected,
        );
    });

    it.each<ChatFormatType>(["slack", "telegram", "whatsapp"])(
        "leaves reference links as written past the limit for %s",
        (format) => {
            const definition = `[a]: h:${"&".repeat(50_000)}`;
            const markdown = `${definition}\n\n${"[a]".repeat(16_660)}`;
            const written = convertMarkdownForChat({ markdown, format });

            expect(written.length).toBeLessThan(1_500_000);
            expect(written).toContain(format === "telegram" ? "\\[a" : "[a]");
        },
    );
});

describe("convertMarkdownForChat over line breaks", () => {
    it.each([
        ["a **bold\nrun** b", "a *bold*\n*run* b"],
        ["*a\nb*", "_a_\n_b_"],
        ["~~a\\\nb~~", "~a~\n~b~"],
        ["**a *b\nc* d**", "*a _b_*\n*_c_ d*"],
        ["**a<br><br>b**", "*a*\n\n*b*"],
        ["## A<br>B", "*A*\n*B*"],
        ["## A <br> B<br>", "*A*\n*B*"],
    ])("marks each line of %j", (markdown, expected) => {
        const [slack, , whatsapp] = convertAll(markdown);
        expect(slack).toBe(expected);
        expect(whatsapp).toBe(expected);
    });

    it.each([
        "**[the\nlog](https://e.com)**",
        "## [the<br>log](https://e.com)",
    ])(
        "writes the line break in the link text of %j as a space",
        (markdown) => {
            const [slack, telegram] = convertAll(markdown);
            expect(slack).toBe("*<https://e.com|the log>*");
            expect(telegram).toBe("*[the log](https://e.com)*");
        },
    );
});

describe("convertMarkdownForChat of quotes and alerts", () => {
    it.each(["> a\n\n> b", "> a\n\n\n> b", "> a\n---\n> b"])(
        "keeps the two quotes of %j apart",
        (markdown) => {
            expect(convertAll(markdown)[0]).toBe("> a\n\n> b");
        },
    );

    it("keeps one quote with two paragraphs as one", () => {
        expect(convertAll("> a\n>\n> b")[0]).toBe("> a\n>\n> b");
    });

    it("writes the marker of an alert as its word", () => {
        expect(convertAll("> [!NOTE]\n> text\n\n> [!TIP]\n>\n> more")).toEqual([
            "> Note\n> text\n\n> Tip\n>\n> more",
            ">Note\n>text\n\n>Tip\n>\n>more",
            "> Note\n> text\n\n> Tip\n>\n> more",
        ]);
    });
});

describe("convertMarkdownForChat with many wide tables", () => {
    it("pads them up to one limit together", () => {
        const table = `|h|i|\n|-|-|\n|${"a".repeat(3000)}|c|\n${"|b|c|\n".repeat(3000)}\n`;
        const written = convertMarkdownForChat({
            markdown: table.repeat(3),
            format: "slack",
        });
        expect(written.length).toBeLessThan(10_000_000);
    });
});

describe("convertMarkdownForChat of HTML and links inside others", () => {
    it.each([
        ["a <!-- x <!-- y --> b", "a  b"],
        [
            "[a [b](https://c.co) d](https://e.co)",
            "[a <https://c.co|b> d](https://e.co)",
        ],
    ])("writes %j", (markdown, slack) => {
        expect(convertMarkdownForChat({ markdown, format: "slack" })).toBe(
            slack,
        );
    });
});

it("uses the first of two definitions with one label", () => {
    const markdown = "[a][l]\n\n[l]: https://x.co\n[L]: https://y.co";

    expect(convertMarkdownForChat({ markdown, format: "slack" })).toBe(
        "<https://x.co|a>",
    );
});

it("breaks a table cell at a <br> and leaves out a comment", () => {
    const markdown = "|a<br>b|\n|-|\n|c<!--d-->|";

    expect(convertMarkdownForChat({ markdown, format: "slack" })).toBe(
        "```\na\nb\n-\nc\n```",
    );
});

it("adds no empty line between list items", () => {
    const convert = (markdown: string): string =>
        convertMarkdownForChat({ markdown, format: "slack" });

    expect(convert("- a\n-\n- b")).toBe("• a\n• b");
    expect(convert("- > a\n- > b")).toBe("> • a\n> • b");
});
