import { extractMarkdownTables } from "../extract-markdown-tables/extract-markdown-tables.js";
import { describe, expect, it } from "vitest";
import { extractMarkdownLinks } from "../extract-markdown-links/extract-markdown-links.js";
import { replaceMarkdownLinks } from "./replace-markdown-links.js";

/** Puts `/x` in front of every address. */
function prefix(markdown: string): string {
    return replaceMarkdownLinks({ markdown, replace: ({ url }) => `/x${url}` });
}

describe("replaceMarkdownLinks", () => {
    it.each([
        ["[a](/b)", "[a](/x/b)"],
        ['[a]( /b "T" ) end', '[a]( /x/b "T" ) end'],
        ["[a](</b c>)", "[a](</x/b%20c>)"],
        ["[![i](/i.png)](/p)", "[![i](/x/i.png)](/x/p)"],
        ["[a]()", "[a](/x)"],
        [
            "\uFEFF# [a](/b)\r\n\r\n> - [c](/d)\r\n",
            "\uFEFF# [a](/x/b)\r\n\r\n> - [c](/x/d)\r\n",
        ],
        ["text\n\t[a](\n\t/b) x", "text\n\t[a](\n\t/x/b) x"],
        ["-\t[a](/b)", "-\t[a](/x/b)"],
        ["---\nt: x\n---\n[a](/b)", "---\nt: x\n---\n[a](/x/b)"],
        ["[a][r] [r]\n\n[r]: /u 'T'", "[a][r] [r]\n\n[r]: /x/u 'T'"],
        ["[r]:\n  </u>\n\n[r][]", "[r]:\n  </x/u>\n\n[r][]"],
    ])("changes only the addresses of %j", (markdown, expected) => {
        expect(prefix(markdown)).toBe(expected);
    });

    it.each([
        "`[a](/b)`",
        "```\n[a](/b)\n```",
        "    [a](/b)",
        "<!-- [a](/b) -->",
        "[unused]: /u",
        "See https://example.com",
        "",
    ])("leaves %j alone", (markdown) => {
        expect(prefix(markdown)).toBe(markdown);
    });

    it("keeps the written form for undefined and for the same address", () => {
        const markdown = "[a](/b&amp;c) <https://e.com> [d](\\(e)";

        expect(
            replaceMarkdownLinks({ markdown, replace: () => undefined }),
        ).toBe(markdown);
        expect(
            replaceMarkdownLinks({ markdown, replace: ({ url }) => url }),
        ).toBe(markdown);
    });

    it("gives replace each link once for each address written", () => {
        const seen: string[] = [];
        replaceMarkdownLinks({
            markdown: "![i][r] [t][r] [u](/u)\n\n[r]: /r",
            replace: ({ kind, text, url }) => {
                seen.push(`${kind} ${text} ${url}`);
                return undefined;
            },
        });

        expect(seen).toEqual(["image i /r", "link u /u"]);
    });

    it("rewrites autolinks", () => {
        const change = (markdown: string, url: string): string =>
            replaceMarkdownLinks({ markdown, replace: () => url });

        expect(change("<https://a.com>", "https://b.com")).toBe(
            "<https://b.com>",
        );
        expect(change("<a@b.com>", "mailto:c@d.com")).toBe("<c@d.com>");
        expect(change("<https://a.com/x_y>", "/local")).toBe(
            "[https://a.com/x\\_y](/local)",
        );
    });

    it.each(["a b", "a)b", "(a", "a<b>", "a\\*b", "a&amp;b", "x?q=1&y=2", ""])(
        "writes %j so that it is read back",
        (url) => {
            for (const markdown of ["[a](/b)", "[a](</b>)", "[a]\n\n[a]: /b"]) {
                const result = replaceMarkdownLinks({
                    markdown,
                    replace: () => url,
                });
                const [link] = extractMarkdownLinks(result);

                expect(decodeURIComponent(link!.url)).toBe(url);
            }
        },
    );

    it("passes on an error from replace", () => {
        expect(() =>
            replaceMarkdownLinks({
                markdown: "[a](/b)",
                replace: () => {
                    throw new Error("no");
                },
            }),
        ).toThrow("no");
    });
});

describe("replaceMarkdownLinks blocks", () => {
    it.each([
        [
            "- ```bash\n  npm i\n  ```\n\nSee [docs](/d)",
            "- ```bash\n  npm i\n  ```\n\nSee [docs](/x)",
        ],
        ["> ~~~\n> [a](/b)\n> ~~~", "> ~~~\n> [a](/b)\n> ~~~"],
        ["> - a\n>\n>   [b](/c)\r\n", "> - a\n>\n>   [b](/x)\r\n"],
        ["> [a](\n>\t/b)", "> [a](\n>\t/x)"],
        [
            "- a\n\n    |  b  | [c](/d) |\n    |-----|---------|",
            "- a\n\n    |  b  | [c](/x) |\n    |-----|---------|",
        ],
        ["> [r]\n>\n> [r]: /u", "> [r]\n>\n> [r]: /x"],
    ])("rewrites %j in place", (markdown, expected) => {
        expect(replaceMarkdownLinks({ markdown, replace: () => "/x" })).toBe(
            expected,
        );
    });
});

describe("replaceMarkdownLinks on an autolink given a relative address", () => {
    it.each([
        ["Wow!<https://a.com>", "Wow\\![https://a.com](/x)"],
        ["Wow\\!<https://a.com>", "Wow\\![https://a.com](/x)"],
        ["[<https://a.com>](/b)", "[<https://a.com>](/x)"],
        [
            "[see <https://a.com>][r]\n\n[r]: /b",
            "[see <https://a.com>][r]\n\n[r]: /x",
        ],
        ["![<https://a.com>](/b)", "![[https://a.com](/x)](/x)"],
        ["[b] <https://a.com>", "[b] [https://a.com](/x)"],
    ])("keeps the meaning of %j", (markdown, expected) => {
        expect(replaceMarkdownLinks({ markdown, replace: () => "/x" })).toBe(
            expected,
        );
    });
});

describe("replaceMarkdownLinks in tables and autolinks", () => {
    it.each(["[x](u)", "![x](<u>)", "<https://a.com>", "<a@b.com>"])(
        "keeps the cell of %s when the address holds a pipe",
        (written) => {
            const markdown = replaceMarkdownLinks({
                markdown: `| a |\n| - |\n| ${written} |`,
                replace: () => "https://e.com/?f=a|b",
            });

            expect(extractMarkdownTables(markdown)[0]!.rows).toHaveLength(1);
            expect(extractMarkdownLinks(markdown)[0]!.url).toBe(
                "https://e.com/?f=a%7Cb",
            );
        },
    );

    it.each([
        "mailto:josé@example.com",
        "mailto:a(b)@example.com",
        "mailto:a|b@x.com",
    ])("writes %s as a link when it cannot be an autolink", (url) => {
        const markdown = replaceMarkdownLinks({
            markdown: "<a@b.com>",
            replace: () => url,
        });

        expect(markdown.startsWith("[a@b.com](")).toBe(true);
        expect(extractMarkdownLinks(markdown)).toHaveLength(1);
    });

    it("percent-encodes a backtick in an autolink", () => {
        expect(
            replaceMarkdownLinks({
                markdown: "a ` <http://a.b>",
                replace: () => "http://x.y/`",
            }),
        ).toBe("a ` <http://x.y/%60>");
    });
});

describe("replaceMarkdownLinks after a reference link", () => {
    it("keeps it a link when an autolink becomes [text](address)", () => {
        const markdown = replaceMarkdownLinks({
            markdown: "[r]<https://a.io>\n\n[r]: /z",
            replace: ({ url }) => (url === "/z" ? url : "docs/a.md"),
        });

        expect(markdown).toBe("[r]<!---->[https://a.io](docs/a.md)\n\n[r]: /z");
        expect(extractMarkdownLinks(markdown).map(({ url }) => url)).toEqual([
            "/z",
            "docs/a.md",
        ]);
    });
});

describe("replaceMarkdownLinks after a label with a colon", () => {
    it.each(["[1]: <https://a.io>.", "> [1]:<https://a.io>."])(
        "does not make a link definition of %j",
        (text) => {
            const markdown = replaceMarkdownLinks({
                markdown: text,
                replace: () => "/g",
            });

            expect(markdown).toBe(
                text.replace("<https://a.io>", "<!---->[https://a.io](/g)"),
            );
            expect(extractMarkdownLinks(markdown)).toHaveLength(1);
        },
    );
});

describe("replaceMarkdownLinks after a short comment", () => {
    it.each(["<!-->", "<!--->"])("reads %s as a whole comment", (comment) => {
        expect(
            replaceMarkdownLinks({
                markdown: `x ${comment} [a](b) -->`,
                replace: () => "c",
            }),
        ).toBe(`x ${comment} [a](c) -->`);
    });

    it("changes an address in a table without outer pipes", () => {
        expect(
            replaceMarkdownLinks({
                markdown: "a | b\n--|--\n[x](/a) | [y](/b)",
                replace: ({ url }) => `/c${url}`,
            }),
        ).toBe("a | b\n--|--\n[x](/c/a) | [y](/c/b)");
    });
});
