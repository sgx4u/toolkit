import { describe, expect, it } from "vitest";
import { extractMarkdownLinks } from "./extract-markdown-links.js";

describe("extractMarkdownLinks", () => {
    it("rejects an unescaped ( inside a parenthesized title", () => {
        expect(extractMarkdownLinks("[foo](/url (title (nested)))")).toEqual(
            [],
        );
        expect(extractMarkdownLinks("[foo](/url (title\\(nested))")).toEqual([
            { kind: "link", text: "foo", url: "/url", title: "title(nested" },
        ]);
    });

    it("reads inline links, images, titles and autolinks", () => {
        expect(extractMarkdownLinks("[text](https://example.com)")).toEqual([
            {
                kind: "link",
                text: "text",
                url: "https://example.com",
                title: undefined,
            },
        ]);
        expect(
            extractMarkdownLinks('[text](https://example.com "Title")'),
        ).toEqual([
            {
                kind: "link",
                text: "text",
                url: "https://example.com",
                title: "Title",
            },
        ]);
        expect(
            extractMarkdownLinks("![alt](https://example.com/a.png)"),
        ).toEqual([
            {
                kind: "image",
                text: "alt",
                url: "https://example.com/a.png",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("<https://example.com>")).toEqual([
            {
                kind: "link",
                text: "https://example.com",
                url: "https://example.com",
                title: undefined,
            },
        ]);
    });

    it("resolves reference links and decodes escapes", () => {
        expect(
            extractMarkdownLinks("[text][id]\n\n[id]: https://example.com"),
        ).toEqual([
            {
                kind: "link",
                text: "text",
                url: "https://example.com",
                title: undefined,
            },
        ]);
        expect(
            extractMarkdownLinks('[Foo][Bar]\n\n[bar]: /url "title"'),
        ).toEqual([
            {
                kind: "link",
                text: "Foo",
                url: "/url",
                title: "title",
            },
        ]);
        expect(
            extractMarkdownLinks("[a \\[b\\]](https://example.com)")[0]?.text,
        ).toBe("a [b]");
        expect(
            extractMarkdownLinks("[text](https://example.com/a\\)b)")[0]?.url,
        ).toBe("https://example.com/a)b");
        expect(extractMarkdownLinks('[foo](/url "ti&amp;tle")')[0]?.title).toBe(
            "ti&tle",
        );
    });

    it("skips code, indented code and front matter", () => {
        expect(extractMarkdownLinks("`[not](https://example.com)`")).toEqual(
            [],
        );
        expect(
            extractMarkdownLinks("```\n[not](https://example.com)\n```"),
        ).toEqual([]);
        expect(extractMarkdownLinks("    [not](https://example.com)")).toEqual(
            [],
        );
        expect(
            extractMarkdownLinks(
                "---\ntitle: x\n---\n[yes](https://example.com)",
            ),
        ).toEqual([
            {
                kind: "link",
                text: "yes",
                url: "https://example.com",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("")).toEqual([]);
        expect(
            extractMarkdownLinks("[text][]\n\n[text]: https://example.com"),
        ).toEqual([
            {
                kind: "link",
                text: "text",
                url: "https://example.com",
                title: undefined,
            },
        ]);
        expect(
            extractMarkdownLinks("[text](<https://example.com/a b>)")[0]?.url,
        ).toBe("https://example.com/a%20b");
        expect(extractMarkdownLinks("[missing][id]")).toEqual([]);
        expect(extractMarkdownLinks("[text](url (with parens))")[0]).toEqual({
            kind: "link",
            text: "text",
            url: "url",
            title: "with parens",
        });
    });

    it("keeps an inner link and drops a link that would contain it", () => {
        expect(extractMarkdownLinks("[foo [bar](/inner)](/outer)")).toEqual([
            {
                kind: "link",
                text: "bar",
                url: "/inner",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo ![bar](/img)](/outer)")).toEqual([
            {
                kind: "link",
                text: "foo ![bar](/img)",
                url: "/outer",
                title: undefined,
            },
            {
                kind: "image",
                text: "bar",
                url: "/img",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("![foo [bar](/inner)](/outer)")).toEqual([
            {
                kind: "image",
                text: "foo [bar](/inner)",
                url: "/outer",
                title: undefined,
            },
            {
                kind: "link",
                text: "bar",
                url: "/inner",
                title: undefined,
            },
        ]);
    });

    it("skips HTML comments and HTML blocks", () => {
        expect(
            extractMarkdownLinks("<!-- [comment](https://example.com) -->"),
        ).toEqual([]);
        expect(
            extractMarkdownLinks(
                "before <!-- [comment](https://example.com) --> after",
            ),
        ).toEqual([]);
        expect(
            extractMarkdownLinks("<div>\n[x](https://example.com)\n</div>"),
        ).toEqual([]);
    });

    it("returns links in document order across blocks", () => {
        const urls = (text: string): string[] =>
            extractMarkdownLinks(text).map((link) => link.url);
        expect(
            urls("# Title with [docs](https://example.com)\n\n[a](/a)"),
        ).toEqual(["https://example.com", "/a"]);
        expect(urls("# head [h](/h)\n\n[foo](/url)")).toEqual(["/h", "/url"]);
        expect(urls("<http://ex.com>\n[foo](/url)\n\n![img](/a.png)")).toEqual([
            "http://ex.com",
            "/url",
            "/a.png",
        ]);
    });

    it("does not let a definition label cross a blank line", () => {
        expect(
            extractMarkdownLinks("[foo\n\nbar]: /url\n\nsee [foo bar]"),
        ).toEqual([]);
        expect(
            extractMarkdownLinks("[foo\n \nbar]: /url\n\nsee [foo bar]"),
        ).toEqual([]);
        expect(extractMarkdownLinks("[\n\nfoo]: /url\n\n[foo]")).toEqual([]);
        expect(
            extractMarkdownLinks("[foo\nbar]: /url\n\nsee [foo bar]"),
        ).toEqual([
            { kind: "link", text: "foo bar", url: "/url", title: undefined },
        ]);
    });

    it("reads an autolink with nothing after the scheme colon", () => {
        expect(extractMarkdownLinks("See <http:> please.")).toEqual([
            { kind: "link", text: "http:", url: "http:", title: undefined },
        ]);
        expect(extractMarkdownLinks("<a:>")).toEqual([]);
    });

    it("decodes only complete character references", () => {
        const one = (text: string) => extractMarkdownLinks(text)[0];
        expect(one("[foo &notit; bar](/url)")?.text).toBe("foo &notit; bar");
        expect(one("[foo](/url?q=&notit;)")?.url).toBe("/url?q=&notit;");
        expect(one('[foo](/url "&notit;")')?.title).toBe("&notit;");
        expect(one("[foo &#39x; bar](/url)")?.text).toBe("foo &#39x; bar");
        expect(one("[foo &ampx; bar](/url)")?.text).toBe("foo &ampx; bar");
        expect(one("[&copy; &notin; &semi; &#35; &#x22;](/url)")?.text).toBe(
            '© ∉ ; # "',
        );
    });

    it("keeps indented HTML inside an open paragraph", () => {
        const link = {
            kind: "link",
            text: "link",
            url: "/url",
            title: undefined,
        };
        expect(extractMarkdownLinks("hello\n    <div>\n[link](/url)")).toEqual([
            link,
        ]);
        expect(extractMarkdownLinks("hello\n\t<div>\n[link](/url)")).toEqual([
            link,
        ]);
        expect(
            extractMarkdownLinks("[link](/url)\n    <div>\n[other](/x)"),
        ).toEqual([
            link,
            { kind: "link", text: "other", url: "/x", title: undefined },
        ]);
    });

    it("reads a link that spans lines of one paragraph", () => {
        expect(extractMarkdownLinks("[foo\nbar](/url)")).toEqual([
            {
                kind: "link",
                text: "foo\nbar",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo](\n/url)")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: undefined,
            },
        ]);
    });

    it("rejects leftover text after a definition destination or title", () => {
        expect(extractMarkdownLinks("[foo]: /url leftover\n\n[foo]")).toEqual(
            [],
        );
        expect(
            extractMarkdownLinks('[foo]: /url "title" leftover\n\n[foo]'),
        ).toEqual([]);
        expect(extractMarkdownLinks("[foo]: <bar>(baz)\n\n[foo]")).toEqual([]);
    });

    it("reads a destination or title on the next line", () => {
        expect(extractMarkdownLinks('[foo]: /url\n  "title"\n\n[foo]')).toEqual(
            [
                {
                    kind: "link",
                    text: "foo",
                    url: "/url",
                    title: "title",
                },
            ],
        );
        expect(
            extractMarkdownLinks('[foo]: /url\n"title" ok\n\n[foo]'),
        ).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo]:\n/url\n\n[foo]")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[\nfoo]: /url\n\n[\nfoo]")).toEqual([
            {
                kind: "link",
                text: "\nfoo",
                url: "/url",
                title: undefined,
            },
        ]);
    });

    it("reads CommonMark 0.31 link reference definition examples", () => {
        expect(extractMarkdownLinks('[foo]: /url "title"\n\n[foo]')).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: "title",
            },
        ]);
        expect(
            extractMarkdownLinks(
                "   [foo]: \n      /url  \n           'the title'  \n\n[foo]",
            ),
        ).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: "the title",
            },
        ]);
        expect(
            extractMarkdownLinks(
                "[Foo*bar\\]]:my_(url) 'title (with parens)'\n\n[Foo*bar\\]]",
            ),
        ).toEqual([
            {
                kind: "link",
                text: "Foo*bar]",
                url: "my_(url)",
                title: "title (with parens)",
            },
        ]);
        expect(
            extractMarkdownLinks("[Foo bar]:\n<my url>\n'title'\n\n[Foo bar]"),
        ).toEqual([
            {
                kind: "link",
                text: "Foo bar",
                url: "my%20url",
                title: "title",
            },
        ]);
        expect(
            extractMarkdownLinks(
                "[foo]: /url '\ntitle\nline1\nline2\n'\n\n[foo]",
            ),
        ).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: "\ntitle\nline1\nline2\n",
            },
        ]);
        expect(
            extractMarkdownLinks(
                "[foo]: /url 'title\n\nwith blank line'\n\n[foo]",
            ),
        ).toEqual([]);
        expect(extractMarkdownLinks("[foo]:\n/url\n\n[foo]")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo]:\n\n[foo]")).toEqual([]);
        expect(extractMarkdownLinks("[foo]: <>\n\n[foo]")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo]: <bar>(baz)\n\n[foo]")).toEqual([]);
        expect(
            extractMarkdownLinks(
                '[foo]: /url\\bar\\*baz "foo\\"bar\\baz"\n\n[foo]',
            ),
        ).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url\\bar*baz",
                title: 'foo"bar\\baz',
            },
        ]);
        expect(extractMarkdownLinks("[foo]\n\n[foo]: url")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "url",
                title: undefined,
            },
        ]);
        expect(
            extractMarkdownLinks("[foo]\n\n[foo]: first\n[foo]: second"),
        ).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "first",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[FOO]: /url\n\n[Foo]")).toEqual([
            {
                kind: "link",
                text: "Foo",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[ΑΓΩ]: /φου\n\n[αγω]")).toEqual([
            {
                kind: "link",
                text: "αγω",
                url: "/φου",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[ß]: /url\n\n[SS]")).toEqual([
            {
                kind: "link",
                text: "SS",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo]: /url\n")).toEqual([]);
        expect(extractMarkdownLinks("[\nfoo\n]: /url\nbar\n")).toEqual([]);
        expect(extractMarkdownLinks('[foo]: /url "title" ok\n')).toEqual([]);
        expect(extractMarkdownLinks('[foo]: /url\n"title" ok\n')).toEqual([]);
        expect(
            extractMarkdownLinks('    [foo]: /url "title"\n\n[foo]'),
        ).toEqual([]);
        expect(extractMarkdownLinks("```\n[foo]: /url\n```\n\n[foo]")).toEqual(
            [],
        );
        expect(extractMarkdownLinks("Foo\n[bar]: /baz\n\n[bar]")).toEqual([]);
        expect(extractMarkdownLinks("# [Foo]\n[foo]: /url\n> bar")).toEqual([
            {
                kind: "link",
                text: "Foo",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo]: /url\nbar\n===\n[foo]")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo]: /url\n===\n[foo]")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(
            extractMarkdownLinks(
                '[foo]: /foo-url "foo"\n[bar]: /bar-url\n  "bar"\n[baz]: /baz-url\n\n[foo],\n[bar],\n[baz]',
            ),
        ).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "/foo-url",
                title: "foo",
            },
            {
                kind: "link",
                text: "bar",
                url: "/bar-url",
                title: "bar",
            },
            {
                kind: "link",
                text: "baz",
                url: "/baz-url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo]\n\n> [foo]: /url")).toEqual([
            { kind: "link", text: "foo", url: "/url", title: undefined },
        ]);
    });

    it("reads CommonMark destinations, fences and hard breaks in labels", () => {
        expect(extractMarkdownLinks("[foo](<bar <baz>)")).toEqual([]);
        expect(extractMarkdownLinks("[foo](<bar\\>baz>)")).toEqual([
            {
                kind: "link",
                text: "foo",
                url: "bar>baz",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo](foo\\ bar)")).toEqual([]);
        expect(extractMarkdownLinks("``` foo`bar\n[link](/url)\n```")).toEqual([
            {
                kind: "link",
                text: "link",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo\\\nbar](/url)")).toEqual([
            {
                kind: "link",
                text: "foo\nbar",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo  \nbar](/url)")).toEqual([
            {
                kind: "link",
                text: "foo\nbar",
                url: "/url",
                title: undefined,
            },
        ]);
        expect(extractMarkdownLinks("[foo](<bar\\<baz>)")[0]?.url).toBe(
            "bar<baz",
        );
        expect(extractMarkdownLinks("[foo](/url\\*bar)")[0]?.url).toBe(
            "/url*bar",
        );
    });

    it("matches the written CommonMark 0.31 link examples", () => {
        const examples: {
            example: number;
            markdown: string;
            links: {
                kind: "link" | "image";
                text: string;
                url: string;
                title: string | undefined;
            }[];
        }[] = [
            {
                example: 12,
                markdown:
                    "\\!\\\"\\#\\$\\%\\&\\'\\(\\)\\*\\+\\,\\-\\.\\/\\:\\;\\<\\=\\>\\?\\@\\[\\\\\\]\\^\\_\\`\\{\\|\\}\\~\n",
                links: [],
            },
            {
                example: 13,
                markdown: "\\\t\\A\\a\\ \\3\\φ\\«\n",
                links: [],
            },
            {
                example: 14,
                markdown:
                    '\\*not emphasized*\n\\<br/> not a tag\n\\[not a link](/foo)\n\\`not code`\n1\\. not a list\n\\* not a list\n\\# not a heading\n\\[foo]: /url "not a reference"\n\\&ouml; not a character entity\n',
                links: [],
            },
            {
                example: 15,
                markdown: "\\\\*emphasis*\n",
                links: [],
            },
            {
                example: 16,
                markdown: "foo\\\nbar\n",
                links: [],
            },
            {
                example: 17,
                markdown: "`` \\[\\` ``\n",
                links: [],
            },
            {
                example: 18,
                markdown: "    \\[\\]\n",
                links: [],
            },
            {
                example: 19,
                markdown: "~~~\n\\[\\]\n~~~\n",
                links: [],
            },
            {
                example: 20,
                markdown: "<https://example.com?find=\\*>\n",
                links: [
                    {
                        kind: "link",
                        text: "https://example.com?find=\\*",
                        url: "https://example.com?find=\\*",
                        title: undefined,
                    },
                ],
            },
            {
                example: 21,
                markdown: '<a href="/bar\\/)">\n',
                links: [],
            },
            {
                example: 22,
                markdown: '[foo](/bar\\* "ti\\*tle")\n',
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/bar*",
                        title: "ti*tle",
                    },
                ],
            },
            {
                example: 23,
                markdown: '[foo]\n\n[foo]: /bar\\* "ti\\*tle"\n',
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/bar*",
                        title: "ti*tle",
                    },
                ],
            },
            {
                example: 24,
                markdown: "``` foo\\+bar\nfoo\n```\n",
                links: [],
            },
            {
                example: 192,
                markdown: '[foo]: /url "title"\n\n[foo]\n',
                links: [
                    { kind: "link", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 193,
                markdown:
                    "   [foo]: \n      /url  \n           'the title'  \n\n[foo]\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: "the title",
                    },
                ],
            },
            {
                example: 194,
                markdown:
                    "[Foo*bar\\]]:my_(url) 'title (with parens)'\n\n[Foo*bar\\]]\n",
                links: [
                    {
                        kind: "link",
                        text: "Foo*bar]",
                        url: "my_(url)",
                        title: "title (with parens)",
                    },
                ],
            },
            {
                example: 195,
                markdown: "[Foo bar]:\n<my url>\n'title'\n\n[Foo bar]\n",
                links: [
                    {
                        kind: "link",
                        text: "Foo bar",
                        url: "my%20url",
                        title: "title",
                    },
                ],
            },
            {
                example: 196,
                markdown: "[foo]: /url '\ntitle\nline1\nline2\n'\n\n[foo]\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: "\ntitle\nline1\nline2\n",
                    },
                ],
            },
            {
                example: 197,
                markdown: "[foo]: /url 'title\n\nwith blank line'\n\n[foo]\n",
                links: [],
            },
            {
                example: 198,
                markdown: "[foo]:\n/url\n\n[foo]\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 199,
                markdown: "[foo]:\n\n[foo]\n",
                links: [],
            },
            {
                example: 200,
                markdown: "[foo]: <>\n\n[foo]\n",
                links: [
                    { kind: "link", text: "foo", url: "", title: undefined },
                ],
            },
            {
                example: 201,
                markdown: "[foo]: <bar>(baz)\n\n[foo]\n",
                links: [],
            },
            {
                example: 202,
                markdown: '[foo]: /url\\bar\\*baz "foo\\"bar\\baz"\n\n[foo]\n',
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url\\bar*baz",
                        title: 'foo"bar\\baz',
                    },
                ],
            },
            {
                example: 203,
                markdown: "[foo]\n\n[foo]: url\n",
                links: [
                    { kind: "link", text: "foo", url: "url", title: undefined },
                ],
            },
            {
                example: 204,
                markdown: "[foo]\n\n[foo]: first\n[foo]: second\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "first",
                        title: undefined,
                    },
                ],
            },
            {
                example: 205,
                markdown: "[FOO]: /url\n\n[Foo]\n",
                links: [
                    {
                        kind: "link",
                        text: "Foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 206,
                markdown: "[ΑΓΩ]: /φου\n\n[αγω]\n",
                links: [
                    {
                        kind: "link",
                        text: "αγω",
                        url: "/φου",
                        title: undefined,
                    },
                ],
            },
            {
                example: 207,
                markdown: "[foo]: /url\n",
                links: [],
            },
            {
                example: 208,
                markdown: "[\nfoo\n]: /url\nbar\n",
                links: [],
            },
            {
                example: 209,
                markdown: '[foo]: /url "title" ok\n',
                links: [],
            },
            {
                example: 210,
                markdown: '[foo]: /url\n"title" ok\n',
                links: [],
            },
            {
                example: 211,
                markdown: '    [foo]: /url "title"\n\n[foo]\n',
                links: [],
            },
            {
                example: 212,
                markdown: "```\n[foo]: /url\n```\n\n[foo]\n",
                links: [],
            },
            {
                example: 213,
                markdown: "Foo\n[bar]: /baz\n\n[bar]\n",
                links: [],
            },
            {
                example: 214,
                markdown: "# [Foo]\n[foo]: /url\n> bar\n",
                links: [
                    {
                        kind: "link",
                        text: "Foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 215,
                markdown: "[foo]: /url\nbar\n===\n[foo]\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 216,
                markdown: "[foo]: /url\n===\n[foo]\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 217,
                markdown:
                    '[foo]: /foo-url "foo"\n[bar]: /bar-url\n  "bar"\n[baz]: /baz-url\n\n[foo],\n[bar],\n[baz]\n',
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/foo-url",
                        title: "foo",
                    },
                    {
                        kind: "link",
                        text: "bar",
                        url: "/bar-url",
                        title: "bar",
                    },
                    {
                        kind: "link",
                        text: "baz",
                        url: "/baz-url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 218,
                markdown: "[foo]\n\n> [foo]: /url\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 482,
                markdown: '[link](/uri "title")\n',
                links: [
                    { kind: "link", text: "link", url: "/uri", title: "title" },
                ],
            },
            {
                example: 483,
                markdown: "[link](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 484,
                markdown: "[](./target.md)\n",
                links: [
                    {
                        kind: "link",
                        text: "",
                        url: "./target.md",
                        title: undefined,
                    },
                ],
            },
            {
                example: 485,
                markdown: "[link]()\n",
                links: [
                    { kind: "link", text: "link", url: "", title: undefined },
                ],
            },
            {
                example: 486,
                markdown: "[link](<>)\n",
                links: [
                    { kind: "link", text: "link", url: "", title: undefined },
                ],
            },
            {
                example: 487,
                markdown: "[]()\n",
                links: [{ kind: "link", text: "", url: "", title: undefined }],
            },
            {
                example: 488,
                markdown: "[link](/my uri)\n",
                links: [],
            },
            {
                example: 489,
                markdown: "[link](</my uri>)\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "/my%20uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 490,
                markdown: "[link](foo\nbar)\n",
                links: [],
            },
            {
                example: 491,
                markdown: "[link](<foo\nbar>)\n",
                links: [],
            },
            {
                example: 492,
                markdown: "[a](<b)c>)\n",
                links: [
                    { kind: "link", text: "a", url: "b)c", title: undefined },
                ],
            },
            {
                example: 493,
                markdown: "[link](<foo\\>)\n",
                links: [],
            },
            {
                example: 494,
                markdown: "[a](<b)c\n[a](<b)c>\n[a](<b>c)\n",
                links: [],
            },
            {
                example: 495,
                markdown: "[link](\\(foo\\))\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "(foo)",
                        title: undefined,
                    },
                ],
            },
            {
                example: 496,
                markdown: "[link](foo(and(bar)))\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "foo(and(bar))",
                        title: undefined,
                    },
                ],
            },
            {
                example: 497,
                markdown: "[link](foo(and(bar))\n",
                links: [],
            },
            {
                example: 498,
                markdown: "[link](foo\\(and\\(bar\\))\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "foo(and(bar)",
                        title: undefined,
                    },
                ],
            },
            {
                example: 499,
                markdown: "[link](<foo(and(bar)>)\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "foo(and(bar)",
                        title: undefined,
                    },
                ],
            },
            {
                example: 500,
                markdown: "[link](foo\\)\\:)\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "foo):",
                        title: undefined,
                    },
                ],
            },
            {
                example: 501,
                markdown:
                    "[link](#fragment)\n\n[link](https://example.com#fragment)\n\n[link](https://example.com?foo=3#frag)\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "#fragment",
                        title: undefined,
                    },
                    {
                        kind: "link",
                        text: "link",
                        url: "https://example.com#fragment",
                        title: undefined,
                    },
                    {
                        kind: "link",
                        text: "link",
                        url: "https://example.com?foo=3#frag",
                        title: undefined,
                    },
                ],
            },
            {
                example: 502,
                markdown: "[link](foo\\bar)\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "foo\\bar",
                        title: undefined,
                    },
                ],
            },
            {
                example: 503,
                markdown: "[link](foo%20b&auml;)\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "foo%20bä",
                        title: undefined,
                    },
                ],
            },
            {
                example: 504,
                markdown: '[link]("title")\n',
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: '"title"',
                        title: undefined,
                    },
                ],
            },
            {
                example: 505,
                markdown:
                    "[link](/url \"title\")\n[link](/url 'title')\n[link](/url (title))\n",
                links: [
                    { kind: "link", text: "link", url: "/url", title: "title" },
                    { kind: "link", text: "link", url: "/url", title: "title" },
                    { kind: "link", text: "link", url: "/url", title: "title" },
                ],
            },
            {
                example: 506,
                markdown: '[link](/url "title \\"&quot;")\n',
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "/url",
                        title: 'title ""',
                    },
                ],
            },
            {
                example: 507,
                markdown: '[link](/url "title")\n',
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: '/url "title"',
                        title: undefined,
                    },
                ],
            },
            {
                example: 508,
                markdown: '[link](/url "title "and" title")\n',
                links: [],
            },
            {
                example: 509,
                markdown: "[link](/url 'title \"and\" title')\n",
                links: [
                    {
                        kind: "link",
                        text: "link",
                        url: "/url",
                        title: 'title "and" title',
                    },
                ],
            },
            {
                example: 510,
                markdown: '[link](   /uri\n  "title"  )\n',
                links: [
                    { kind: "link", text: "link", url: "/uri", title: "title" },
                ],
            },
            {
                example: 511,
                markdown: "[link] (/uri)\n",
                links: [],
            },
            {
                example: 512,
                markdown: "[link [foo [bar]]](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "link [foo [bar]]",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 513,
                markdown: "[link] bar](/uri)\n",
                links: [],
            },
            {
                example: 514,
                markdown: "[link [bar](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "bar",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 515,
                markdown: "[link \\[bar](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "link [bar",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 516,
                markdown: "[link *foo **bar** `#`*](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "link *foo **bar** `#`*",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 517,
                markdown: "[![moon](moon.jpg)](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "![moon](moon.jpg)",
                        url: "/uri",
                        title: undefined,
                    },
                    {
                        kind: "image",
                        text: "moon",
                        url: "moon.jpg",
                        title: undefined,
                    },
                ],
            },
            {
                example: 518,
                markdown: "[foo [bar](/uri)](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "bar",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 519,
                markdown: "[foo *[bar [baz](/uri)](/uri)*](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "baz",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 520,
                markdown: "![[[foo](uri1)](uri2)](uri3)\n",
                links: [
                    {
                        kind: "image",
                        text: "[[foo](uri1)](uri2)",
                        url: "uri3",
                        title: undefined,
                    },
                    {
                        kind: "link",
                        text: "foo",
                        url: "uri1",
                        title: undefined,
                    },
                ],
            },
            {
                example: 521,
                markdown: "*[foo*](/uri)\n",
                links: [
                    {
                        kind: "link",
                        text: "foo*",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 522,
                markdown: "[foo *bar](baz*)\n",
                links: [
                    {
                        kind: "link",
                        text: "foo *bar",
                        url: "baz*",
                        title: undefined,
                    },
                ],
            },
            {
                example: 523,
                markdown: "*foo [bar* baz]\n",
                links: [],
            },
            {
                example: 524,
                markdown: '[foo <bar attr="](baz)">\n',
                links: [],
            },
            {
                example: 525,
                markdown: "[foo`](/uri)`\n",
                links: [],
            },
            {
                example: 526,
                markdown: "[foo<https://example.com/?search=](uri)>\n",
                links: [
                    {
                        kind: "link",
                        text: "https://example.com/?search=](uri)",
                        url: "https://example.com/?search=](uri)",
                        title: undefined,
                    },
                ],
            },
            {
                example: 527,
                markdown: '[foo][bar]\n\n[bar]: /url "title"\n',
                links: [
                    { kind: "link", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 528,
                markdown: "[link [foo [bar]]][ref]\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "link [foo [bar]]",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 529,
                markdown: "[link \\[bar][ref]\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "link [bar",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 530,
                markdown: "[link *foo **bar** `#`*][ref]\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "link *foo **bar** `#`*",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 531,
                markdown: "[![moon](moon.jpg)][ref]\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "![moon](moon.jpg)",
                        url: "/uri",
                        title: undefined,
                    },
                    {
                        kind: "image",
                        text: "moon",
                        url: "moon.jpg",
                        title: undefined,
                    },
                ],
            },
            {
                example: 532,
                markdown: "[foo [bar](/uri)][ref]\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "bar",
                        url: "/uri",
                        title: undefined,
                    },
                    {
                        kind: "link",
                        text: "ref",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 533,
                markdown: "[foo *bar [baz][ref]*][ref]\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "baz",
                        url: "/uri",
                        title: undefined,
                    },
                    {
                        kind: "link",
                        text: "ref",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 534,
                markdown: "*[foo*][ref]\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "foo*",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 535,
                markdown: "[foo *bar][ref]*\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "foo *bar",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 536,
                markdown: '[foo <bar attr="][ref]">\n\n[ref]: /uri\n',
                links: [],
            },
            {
                example: 537,
                markdown: "[foo`][ref]`\n\n[ref]: /uri\n",
                links: [],
            },
            {
                example: 538,
                markdown:
                    "[foo<https://example.com/?search=][ref]>\n\n[ref]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "https://example.com/?search=][ref]",
                        url: "https://example.com/?search=][ref]",
                        title: undefined,
                    },
                ],
            },
            {
                example: 539,
                markdown: '[foo][BaR]\n\n[bar]: /url "title"\n',
                links: [
                    { kind: "link", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 540,
                markdown: "[ẞ]\n\n[SS]: /url\n",
                links: [
                    { kind: "link", text: "ẞ", url: "/url", title: undefined },
                ],
            },
            {
                example: 541,
                markdown: "[Foo\n  bar]: /url\n\n[Baz][Foo bar]\n",
                links: [
                    {
                        kind: "link",
                        text: "Baz",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 542,
                markdown: '[foo] [bar]\n\n[bar]: /url "title"\n',
                links: [
                    { kind: "link", text: "bar", url: "/url", title: "title" },
                ],
            },
            {
                example: 543,
                markdown: '[foo]\n[bar]\n\n[bar]: /url "title"\n',
                links: [
                    { kind: "link", text: "bar", url: "/url", title: "title" },
                ],
            },
            {
                example: 544,
                markdown: "[foo]: /url1\n\n[foo]: /url2\n\n[bar][foo]\n",
                links: [
                    {
                        kind: "link",
                        text: "bar",
                        url: "/url1",
                        title: undefined,
                    },
                ],
            },
            {
                example: 545,
                markdown: "[bar][foo\\!]\n\n[foo!]: /url\n",
                links: [],
            },
            {
                example: 546,
                markdown: "[foo][ref[]\n\n[ref[]: /uri\n",
                links: [],
            },
            {
                example: 547,
                markdown: "[foo][ref[bar]]\n\n[ref[bar]]: /uri\n",
                links: [],
            },
            {
                example: 548,
                markdown: "[[[foo]]]\n\n[[[foo]]]: /url\n",
                links: [],
            },
            {
                example: 549,
                markdown: "[foo][ref\\[]\n\n[ref\\[]: /uri\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 550,
                markdown: "[bar\\\\]: /uri\n\n[bar\\\\]\n",
                links: [
                    {
                        kind: "link",
                        text: "bar\\",
                        url: "/uri",
                        title: undefined,
                    },
                ],
            },
            {
                example: 551,
                markdown: "[]\n\n[]: /uri\n",
                links: [],
            },
            {
                example: 552,
                markdown: "[\n ]\n\n[\n ]: /uri\n",
                links: [],
            },
            {
                example: 553,
                markdown: '[foo][]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "link", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 554,
                markdown: '[*foo* bar][]\n\n[*foo* bar]: /url "title"\n',
                links: [
                    {
                        kind: "link",
                        text: "*foo* bar",
                        url: "/url",
                        title: "title",
                    },
                ],
            },
            {
                example: 555,
                markdown: '[Foo][]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "link", text: "Foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 556,
                markdown: '[foo] \n[]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "link", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 557,
                markdown: '[foo]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "link", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 558,
                markdown: '[*foo* bar]\n\n[*foo* bar]: /url "title"\n',
                links: [
                    {
                        kind: "link",
                        text: "*foo* bar",
                        url: "/url",
                        title: "title",
                    },
                ],
            },
            {
                example: 559,
                markdown: '[[*foo* bar]]\n\n[*foo* bar]: /url "title"\n',
                links: [
                    {
                        kind: "link",
                        text: "*foo* bar",
                        url: "/url",
                        title: "title",
                    },
                ],
            },
            {
                example: 560,
                markdown: "[[bar [foo]\n\n[foo]: /url\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 561,
                markdown: '[Foo]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "link", text: "Foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 562,
                markdown: "[foo] bar\n\n[foo]: /url\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 563,
                markdown: '\\[foo]\n\n[foo]: /url "title"\n',
                links: [],
            },
            {
                example: 564,
                markdown: "[foo*]: /url\n\n*[foo*]\n",
                links: [
                    {
                        kind: "link",
                        text: "foo*",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 565,
                markdown: "[foo][bar]\n\n[foo]: /url1\n[bar]: /url2\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url2",
                        title: undefined,
                    },
                ],
            },
            {
                example: 566,
                markdown: "[foo][]\n\n[foo]: /url1\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url1",
                        title: undefined,
                    },
                ],
            },
            {
                example: 567,
                markdown: "[foo]()\n\n[foo]: /url1\n",
                links: [
                    { kind: "link", text: "foo", url: "", title: undefined },
                ],
            },
            {
                example: 568,
                markdown: "[foo](not a link)\n\n[foo]: /url1\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url1",
                        title: undefined,
                    },
                ],
            },
            {
                example: 569,
                markdown: "[foo][bar][baz]\n\n[baz]: /url\n",
                links: [
                    {
                        kind: "link",
                        text: "bar",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 570,
                markdown: "[foo][bar][baz]\n\n[baz]: /url1\n[bar]: /url2\n",
                links: [
                    {
                        kind: "link",
                        text: "foo",
                        url: "/url2",
                        title: undefined,
                    },
                    {
                        kind: "link",
                        text: "baz",
                        url: "/url1",
                        title: undefined,
                    },
                ],
            },
            {
                example: 571,
                markdown: "[foo][bar][baz]\n\n[baz]: /url1\n[foo]: /url2\n",
                links: [
                    {
                        kind: "link",
                        text: "bar",
                        url: "/url1",
                        title: undefined,
                    },
                ],
            },
            {
                example: 572,
                markdown: '![foo](/url "title")\n',
                links: [
                    { kind: "image", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 573,
                markdown:
                    '![foo *bar*]\n\n[foo *bar*]: train.jpg "train & tracks"\n',
                links: [
                    {
                        kind: "image",
                        text: "foo *bar*",
                        url: "train.jpg",
                        title: "train & tracks",
                    },
                ],
            },
            {
                example: 574,
                markdown: "![foo ![bar](/url)](/url2)\n",
                links: [
                    {
                        kind: "image",
                        text: "foo ![bar](/url)",
                        url: "/url2",
                        title: undefined,
                    },
                    {
                        kind: "image",
                        text: "bar",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 575,
                markdown: "![foo [bar](/url)](/url2)\n",
                links: [
                    {
                        kind: "image",
                        text: "foo [bar](/url)",
                        url: "/url2",
                        title: undefined,
                    },
                    {
                        kind: "link",
                        text: "bar",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 576,
                markdown:
                    '![foo *bar*][]\n\n[foo *bar*]: train.jpg "train & tracks"\n',
                links: [
                    {
                        kind: "image",
                        text: "foo *bar*",
                        url: "train.jpg",
                        title: "train & tracks",
                    },
                ],
            },
            {
                example: 577,
                markdown:
                    '![foo *bar*][foobar]\n\n[FOOBAR]: train.jpg "train & tracks"\n',
                links: [
                    {
                        kind: "image",
                        text: "foo *bar*",
                        url: "train.jpg",
                        title: "train & tracks",
                    },
                ],
            },
            {
                example: 578,
                markdown: "![foo](train.jpg)\n",
                links: [
                    {
                        kind: "image",
                        text: "foo",
                        url: "train.jpg",
                        title: undefined,
                    },
                ],
            },
            {
                example: 579,
                markdown: 'My ![foo bar](/path/to/train.jpg  "title"   )\n',
                links: [
                    {
                        kind: "image",
                        text: "foo bar",
                        url: "/path/to/train.jpg",
                        title: "title",
                    },
                ],
            },
            {
                example: 580,
                markdown: "![foo](<url>)\n",
                links: [
                    {
                        kind: "image",
                        text: "foo",
                        url: "url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 581,
                markdown: "![](/url)\n",
                links: [
                    { kind: "image", text: "", url: "/url", title: undefined },
                ],
            },
            {
                example: 582,
                markdown: "![foo][bar]\n\n[bar]: /url\n",
                links: [
                    {
                        kind: "image",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 583,
                markdown: "![foo][bar]\n\n[BAR]: /url\n",
                links: [
                    {
                        kind: "image",
                        text: "foo",
                        url: "/url",
                        title: undefined,
                    },
                ],
            },
            {
                example: 584,
                markdown: '![foo][]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "image", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 585,
                markdown: '![*foo* bar][]\n\n[*foo* bar]: /url "title"\n',
                links: [
                    {
                        kind: "image",
                        text: "*foo* bar",
                        url: "/url",
                        title: "title",
                    },
                ],
            },
            {
                example: 586,
                markdown: '![Foo][]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "image", text: "Foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 587,
                markdown: '![foo] \n[]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "image", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 588,
                markdown: '![foo]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "image", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 589,
                markdown: '![*foo* bar]\n\n[*foo* bar]: /url "title"\n',
                links: [
                    {
                        kind: "image",
                        text: "*foo* bar",
                        url: "/url",
                        title: "title",
                    },
                ],
            },
            {
                example: 590,
                markdown: '![[foo]]\n\n[[foo]]: /url "title"\n',
                links: [],
            },
            {
                example: 591,
                markdown: '![Foo]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "image", text: "Foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 592,
                markdown: '!\\[foo]\n\n[foo]: /url "title"\n',
                links: [],
            },
            {
                example: 593,
                markdown: '\\![foo]\n\n[foo]: /url "title"\n',
                links: [
                    { kind: "link", text: "foo", url: "/url", title: "title" },
                ],
            },
            {
                example: 594,
                markdown: "<http://foo.bar.baz>\n",
                links: [
                    {
                        kind: "link",
                        text: "http://foo.bar.baz",
                        url: "http://foo.bar.baz",
                        title: undefined,
                    },
                ],
            },
            {
                example: 595,
                markdown: "<https://foo.bar.baz/test?q=hello&id=22&boolean>\n",
                links: [
                    {
                        kind: "link",
                        text: "https://foo.bar.baz/test?q=hello&id=22&boolean",
                        url: "https://foo.bar.baz/test?q=hello&id=22&boolean",
                        title: undefined,
                    },
                ],
            },
            {
                example: 596,
                markdown: "<irc://foo.bar:2233/baz>\n",
                links: [
                    {
                        kind: "link",
                        text: "irc://foo.bar:2233/baz",
                        url: "irc://foo.bar:2233/baz",
                        title: undefined,
                    },
                ],
            },
            {
                example: 597,
                markdown: "<MAILTO:FOO@BAR.BAZ>\n",
                links: [
                    {
                        kind: "link",
                        text: "MAILTO:FOO@BAR.BAZ",
                        url: "MAILTO:FOO@BAR.BAZ",
                        title: undefined,
                    },
                ],
            },
            {
                example: 598,
                markdown: "<a+b+c:d>\n",
                links: [
                    {
                        kind: "link",
                        text: "a+b+c:d",
                        url: "a+b+c:d",
                        title: undefined,
                    },
                ],
            },
            {
                example: 599,
                markdown: "<made-up-scheme://foo,bar>\n",
                links: [
                    {
                        kind: "link",
                        text: "made-up-scheme://foo,bar",
                        url: "made-up-scheme://foo,bar",
                        title: undefined,
                    },
                ],
            },
            {
                example: 600,
                markdown: "<https://../>\n",
                links: [
                    {
                        kind: "link",
                        text: "https://../",
                        url: "https://../",
                        title: undefined,
                    },
                ],
            },
            {
                example: 601,
                markdown: "<localhost:5001/foo>\n",
                links: [
                    {
                        kind: "link",
                        text: "localhost:5001/foo",
                        url: "localhost:5001/foo",
                        title: undefined,
                    },
                ],
            },
            {
                example: 602,
                markdown: "<https://foo.bar/baz bim>\n",
                links: [],
            },
            {
                example: 603,
                markdown: "<https://example.com/\\[\\>\n",
                links: [
                    {
                        kind: "link",
                        text: "https://example.com/\\[\\",
                        url: "https://example.com/\\[\\",
                        title: undefined,
                    },
                ],
            },
            {
                example: 604,
                markdown: "<foo@bar.example.com>\n",
                links: [
                    {
                        kind: "link",
                        text: "foo@bar.example.com",
                        url: "mailto:foo@bar.example.com",
                        title: undefined,
                    },
                ],
            },
            {
                example: 605,
                markdown: "<foo+special@Bar.baz-bar0.com>\n",
                links: [
                    {
                        kind: "link",
                        text: "foo+special@Bar.baz-bar0.com",
                        url: "mailto:foo+special@Bar.baz-bar0.com",
                        title: undefined,
                    },
                ],
            },
            {
                example: 606,
                markdown: "<foo\\+@bar.example.com>\n",
                links: [],
            },
            {
                example: 607,
                markdown: "<>\n",
                links: [],
            },
            {
                example: 608,
                markdown: "< https://foo.bar >\n",
                links: [],
            },
            {
                example: 609,
                markdown: "<m:abc>\n",
                links: [],
            },
            {
                example: 610,
                markdown: "<foo.bar.baz>\n",
                links: [],
            },
            {
                example: 611,
                markdown: "https://example.com\n",
                links: [],
            },
            {
                example: 612,
                markdown: "foo@bar.example.com\n",
                links: [],
            },
        ];
        for (const example of examples) {
            expect(
                extractMarkdownLinks(example.markdown),
                `example ${example.example}`,
            ).toEqual(example.links);
        }
    });

    it("finishes 100,000-character hostile Markdown in linear time", () => {
        const inputs = [
            "[".repeat(100_000),
            "![ ".repeat(Math.floor(100_000 / 3)),
            "[a](".repeat(25_000),
            "[](".repeat(Math.floor(100_000 / 3)),
            "[\n".repeat(50_000),
            "[foo]: /url leftover\n".repeat(4_000),
            "<".repeat(100_000),
        ];

        for (const text of inputs) {
            const started = performance.now();
            extractMarkdownLinks(text);
            expect(performance.now() - started).toBeLessThan(2000);
        }
    });

    it("needs a space or line ending between a destination and a title", () => {
        expect(extractMarkdownLinks("[foo](<bar>(baz))")).toEqual([]);
        expect(extractMarkdownLinks('[foo](<bar>"baz")')).toEqual([]);
        expect(extractMarkdownLinks("[foo](<bar>'baz')")).toEqual([]);
        expect(extractMarkdownLinks('[foo](<bar> "baz")')).toEqual([
            { kind: "link", text: "foo", url: "bar", title: "baz" },
        ]);
    });

    it("rejects a reference label with an unescaped bracket or over 999 characters", () => {
        const definition = "\n\n[ref]: /uri";
        expect(extractMarkdownLinks(`[foo][ref[bar]]${definition}`)).toEqual(
            [],
        );
        expect(
            extractMarkdownLinks(
                `[foo][${"a".repeat(1000)}]\n\n[${"a".repeat(1000)}]: /uri`,
            ),
        ).toEqual([]);
        expect(
            extractMarkdownLinks(
                `[foo][${"a".repeat(999)}]\n\n[${"a".repeat(999)}]: /uri`,
            ),
        ).toEqual([
            { kind: "link", text: "foo", url: "/uri", title: undefined },
        ]);
        expect(extractMarkdownLinks(`[foo][r\\]f]\n\n[r\\]f]: /uri`)).toEqual([
            { kind: "link", text: "foo", url: "/uri", title: undefined },
        ]);
    });

    it("reads at most 32 levels of nested images", () => {
        const nest = (depth: number): string =>
            `${"![".repeat(depth)}a${"](x)".repeat(depth)}`;
        expect(extractMarkdownLinks(nest(32))).toHaveLength(32);
        expect(extractMarkdownLinks(nest(33))).toHaveLength(32);
        expect(extractMarkdownLinks(nest(2))).toEqual([
            { kind: "image", text: "![a](x)", url: "x", title: undefined },
            { kind: "image", text: "a", url: "x", title: undefined },
        ]);

        const started = performance.now();
        expect(extractMarkdownLinks(nest(50_000))).toHaveLength(32);
        expect(performance.now() - started).toBeLessThan(1000);
    });

    it("finishes 300,000-character runs of openers before one closer", () => {
        const size = 300_000;
        const inputs = [
            `${"<".repeat(size)}>`,
            `${"<a ".repeat(size / 3)}>`,
            `${"<a".repeat(size / 2)}>`,
            `${"<a:".repeat(size / 3)}>`,
            `${"<?".repeat(size / 2)}>`,
            `${"<!--".repeat(size / 4)}>`,
            `${"<![CDATA[".repeat(size / 9)}>`,
            `${"&".repeat(size)};`,
            `${"[a](<".repeat(size / 5)})`,
            `${"[a][".repeat(size / 4)}]`,
            `${"[foo][bar".repeat(size / 9)}]`,
            `${"[".repeat(size / 2)}${"]".repeat(size / 2)}`,
            `[foo]: /url\n\n${"[".repeat(size / 2)}${"]".repeat(size / 2)}`,
            `${"![".repeat(size / 4)}${"]".repeat(size / 4)}`,
        ];

        for (const text of inputs) {
            const started = performance.now();
            extractMarkdownLinks(text);
            expect(performance.now() - started).toBeLessThan(1000);
        }
    });
});

describe("extractMarkdownLinks blocks", () => {
    const urls = (markdown: string): string[] =>
        extractMarkdownLinks(markdown).map(({ url }) => url);

    it.each([
        ["- ```bash\n  npm i\n  ```\n\nSee [docs](/d)", ["/d"]],
        ["1. Step\n\n    See [docs](/d).", ["/d"]],
        ["- a\n\n    - [b](/c)", ["/c"]],
        ["> ~~~\n> [a](/b)\n> ~~~", []],
        ["> - ```\n>   [a](/b)\n>   ```", []],
        ["- a\n\n          [b](/c)", []],
        ['+++\n# Site settings\ndocs = "[a](/b)"\n+++\n# Real\n', []],
        ["| [a](/b) | c |\n|---|---|\n| d | [e](/f) |", ["/b", "/f"]],
        ["> [a]\n\n- [a]: /in-a-list", ["/in-a-list"]],
    ])("reads the blocks of %j", (markdown, expected) => {
        expect(urls(markdown)).toEqual(expected);
    });

    it.each([
        `[${" ".repeat(100_000)}a](x)`,
        `${"[".repeat(50_000)}${"[a](b)".repeat(8000)}`,
    ])("finishes a long run quickly", (markdown) => {
        const started = performance.now();
        extractMarkdownLinks(markdown);
        expect(performance.now() - started).toBeLessThan(2000);
    });
});

describe("extractMarkdownLinks after a short comment", () => {
    it.each(["<!-->", "<!--->"])("reads %s as a whole comment", (comment) => {
        expect(extractMarkdownLinks(`x ${comment} [a](b) -->`)).toHaveLength(1);
    });
});

describe("extractMarkdownLinks shortcut references", () => {
    it.each(["[a][ b", "[a][", "[a][[b]", "see [a][b [c] d"])(
        "reads the link of %j, whose second bracket is no label",
        (text) => {
            expect(extractMarkdownLinks(`${text}\n\n[a]: /u`)).toMatchObject([
                { text: "a", url: "/u" },
            ]);
        },
    );

    it("reads one before a link in brackets", () => {
        expect(
            extractMarkdownLinks("[1][[2]](/y)\n\n[1]: /x").map(
                ({ url }) => url,
            ),
        ).toEqual(["/x", "/y"]);
    });

    it("reads no definition from a title with an unescaped (", () => {
        expect(extractMarkdownLinks("[a]: /u (x (y)\n\n[a]")).toEqual([]);
    });

    it("limits what using a definition again adds", () => {
        const url = `h:${"u".repeat(50_000)}`;
        const markdown = `[a]: ${url}\n[b]: /b\n\n${"[a]".repeat(100)} [b]`;
        const links = extractMarkdownLinks(markdown);

        // The first use is free, and one more fits in 100,000 characters.
        expect(links.map((link) => link.url)).toEqual([url, url, "/b"]);
    });

    it("writes a space of an address as %20, also one from a reference", () => {
        const urls = extractMarkdownLinks("[a](</b c>) [d](/e&#32;f)").map(
            ({ url }) => url,
        );

        expect(urls).toEqual(["/b%20c", "/e%20f"]);
    });
});
