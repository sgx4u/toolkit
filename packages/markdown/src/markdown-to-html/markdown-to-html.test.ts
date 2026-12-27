import { describe, expect, it } from "vitest";
import { extractHeadings } from "../extract-headings/extract-headings.js";
import { htmlToMarkdown } from "../html-to-markdown/html-to-markdown.js";
import { markdownToHtml } from "./markdown-to-html.js";

/** The paragraph that the inline content gives. */
function paragraph(content: string): string {
    return `<p>${content}</p>\n`;
}

describe("markdownToHtml blocks", () => {
    it.each([
        ["", ""],
        ["  \n\n", ""],
        ["Plain line\nand more", "<p>Plain line\nand more</p>\n"],
        ["## Two ##", "<h2>Two</h2>\n"],
        ["Big\nTitle\n===", "<h1>Big\nTitle</h1>\n"],
        ["one\n\n***\n\ntwo", "<p>one</p>\n<hr />\n<p>two</p>\n"],
        ["> said\nlazy", "<blockquote>\n<p>said\nlazy</p>\n</blockquote>\n"],
        [">\n", "<blockquote>\n</blockquote>\n"],
        [
            "    let a;\n\n    a = 1;\n\n",
            "<pre><code>let a;\n\na = 1;\n</code></pre>\n",
        ],
        [
            "~~~ts title\nconst a = '<';\n~~~",
            "<pre><code class=\"language-ts\">const a = '&lt;';\n</code></pre>\n",
        ],
        ["```\nopen", "<pre><code>open\n</code></pre>\n"],
        ["---\ntitle: x\n---\nBody", "<p>Body</p>\n"],
        ["+++\na = 1\n+++\nBody", "<p>Body</p>\n"],
        ["\uFEFF# T", "<h1>T</h1>\n"],
        ["a\r\n\r\nb", "<p>a</p>\n<p>b</p>\n"],
        ["[only]: /a", ""],
    ])("renders %j", (markdown, html) => {
        expect(markdownToHtml(markdown)).toBe(html);
    });

    it.each([
        ["- a\n- b", "<ul>\n<li>a</li>\n<li>b</li>\n</ul>\n"],
        [
            "- a\n\n- b",
            "<ul>\n<li>\n<p>a</p>\n</li>\n<li>\n<p>b</p>\n</li>\n</ul>\n",
        ],
        ["- a\n-\n- b", "<ul>\n<li>a</li>\n<li></li>\n<li>b</li>\n</ul>\n"],
        ["4) d\n5) e", '<ol start="4">\n<li>d</li>\n<li>e</li>\n</ol>\n'],
        ["0. z", '<ol start="0">\n<li>z</li>\n</ol>\n'],
        ["- a\n+ b", "<ul>\n<li>a</li>\n</ul>\n<ul>\n<li>b</li>\n</ul>\n"],
        [
            "- a\n  - b\n\n- c",
            "<ul>\n<li>\n<p>a</p>\n<ul>\n<li>b</li>\n</ul>\n</li>\n<li>\n<p>c</p>\n</li>\n</ul>\n",
        ],
        [
            "- a\n  - b\n\n    c\n- d",
            "<ul>\n<li>a\n<ul>\n<li>\n<p>b</p>\n<p>c</p>\n</li>\n</ul>\n</li>\n<li>d</li>\n</ul>\n",
        ],
        [
            "- > a\n  >\n- b",
            "<ul>\n<li>\n<blockquote>\n<p>a</p>\n</blockquote>\n</li>\n<li>b</li>\n</ul>\n",
        ],
        [
            "> - a\n>\n> - b",
            "<blockquote>\n<ul>\n<li>\n<p>a</p>\n</li>\n<li>\n<p>b</p>\n</li>\n</ul>\n</blockquote>\n",
        ],
        [
            "-     x\n\n- y",
            "<ul>\n<li>\n<pre><code>x\n</code></pre>\n</li>\n<li>\n<p>y</p>\n</li>\n</ul>\n",
        ],
        [
            "- # h\n  text\n  > q",
            "<ul>\n<li>\n<h1>h</h1>\ntext\n<blockquote>\n<p>q</p>\n</blockquote>\n</li>\n</ul>\n",
        ],
    ])("nests %j", (markdown, html) => {
        expect(markdownToHtml(markdown)).toBe(html);
    });

    it("writes task boxes", () => {
        expect(markdownToHtml("- [ ] do\n- [X] *done*\n- [ ]")).toBe(
            '<ul>\n<li><input type="checkbox" disabled="" /> do</li>\n<li><input type="checkbox" checked="" disabled="" /> <em>done</em></li>\n<li>[ ]</li>\n</ul>\n',
        );
        expect(markdownToHtml("- [x] a\n\n  [x] b")).toBe(
            '<ul>\n<li>\n<p><input type="checkbox" checked="" disabled="" /> a</p>\n<p>[x] b</p>\n</li>\n</ul>\n',
        );
    });

    it("writes tables with the alignment that is named", () => {
        expect(markdownToHtml("a|b|c|d\n-|:-|:-:|-:\n`x\\|y`|**z**")).toBe(
            '<table>\n<thead>\n<tr>\n<th>a</th>\n<th align="left">b</th>\n<th align="center">c</th>\n<th align="right">d</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td><code>x|y</code></td>\n<td align="left"><strong>z</strong></td>\n<td align="center"></td>\n<td align="right"></td>\n</tr>\n</tbody>\n</table>\n',
        );
        expect(markdownToHtml("|a|\n|-|")).toBe(
            "<table>\n<thead>\n<tr>\n<th>a</th>\n</tr>\n</thead>\n</table>\n",
        );
    });

    it("leaves short rows short past the limit", () => {
        const markdown = `${"a|".repeat(200)}\n${"-|".repeat(200)}\n${"b\n".repeat(200)}`;
        const cells = markdownToHtml(markdown).match(/<td>/g);

        expect(cells!.length).toBeGreaterThan(200);
        expect(cells!.length).toBeLessThan(200 * 200);
    });
});

describe("markdownToHtml inline", () => {
    it.each([
        [
            "*a* _b_ **c** __d__",
            "<em>a</em> <em>b</em> <strong>c</strong> <strong>d</strong>",
        ],
        ["***a** b*", "<em><strong>a</strong> b</em>"],
        ["snake_case_name 2 * 3", "snake_case_name 2 * 3"],
        ["~a~ ~~b~~ ~~~c~~~ ~~d~", "<del>a</del> <del>b</del> ~~~c~~~ ~~d~"],
        ["`` a`b `` `open", "<code>a`b</code> `open"],
        ["\\*a\\* \\q &copy; &#x41; &nope;", "*a* \\q © A &amp;nope;"],
        ["a  \nb\\\nc \nd", "a<br />\nb<br />\nc\nd"],
        ["end\\", "end\\"],
        [
            '[a](/b "c") ![d *e*](f.png)',
            '<a href="/b" title="c">a</a> <img src="f.png" alt="d e" />',
        ],
        ["![a [b](c) ![d](e)](f)", '<img src="f" alt="a b d" />'],
        ["[[a](b)](c)", '[<a href="b">a</a>](c)'],
        ["[*a](b)*", '<a href="b">*a</a>*'],
        ["*[a*](b)", '*<a href="b">a*</a>'],
        [
            "[a](</b c>) [d](e(f)g)",
            '<a href="/b%20c">a</a> <a href="e(f)g">d</a>',
        ],
        ["[a](%20é%) [b] ]", '<a href="%20%C3%A9%25">a</a> [b] ]'],
        ["![a", "![a"],
        [
            "<https://a.com/x> <b@c.de>",
            '<a href="https://a.com/x">https://a.com/x</a> <a href="mailto:b@c.de">b@c.de</a>',
        ],
    ])("renders %j", (markdown, content) => {
        expect(markdownToHtml(markdown)).toBe(paragraph(content));
    });

    it("follows reference links of every form", () => {
        const markdown =
            '[a][R] [r][] [r] ![r] [a][no] [x]\n\n[r]: /u "t"\n[r]: /other';

        expect(markdownToHtml(markdown)).toBe(
            paragraph(
                '<a href="/u" title="t">a</a> <a href="/u" title="t">r</a> <a href="/u" title="t">r</a> <img src="/u" alt="r" title="t" /> [a][no] [x]',
            ),
        );
    });

    it("stops writing a long address again past the limit", () => {
        const address = `/${"u".repeat(60_000)}`;
        const html = markdownToHtml(`[a] [a] [a] [a]\n\n[a]: ${address}`);

        expect(html.split("href=").length - 1).toBe(2);
        expect(html).toContain("[a] [a]</p>");
    });

    it("keeps images nested past the limit as text", () => {
        const markdown = `${"![".repeat(40)}a${"](b)".repeat(40)}`;

        expect(markdownToHtml(markdown)).toContain("](b)");
    });
});

describe("markdownToHtml bare addresses", () => {
    it.each([
        ["www.a.com.", '<a href="http://www.a.com">www.a.com</a>.'],
        [
            "(https://a.com/x_(y)).",
            '(<a href="https://a.com/x_(y)">https://a.com/x_(y)</a>).',
        ],
        [
            "**https://a.com/__init__.py**",
            '<strong><a href="https://a.com/__init__.py">https://a.com/__init__.py</a></strong>',
        ],
        [
            "http://a.com/?q=1&hl;",
            '<a href="http://a.com/?q=1">http://a.com/?q=1</a>&amp;hl;',
        ],
        ["http://a.com/1;", '<a href="http://a.com/1">http://a.com/1</a>;'],
        [
            "mail a.b+c@d-e.co.",
            'mail <a href="mailto:a.b+c@d-e.co">a.b+c@d-e.co</a>.',
        ],
        ["_a@b.co", '_<a href="mailto:a@b.co">a@b.co</a>'],
        ["a@b.co_ a@b http:// www.", "a@b.co_ a@b http:// www."],
        ["_Mail a@b.co._", '<em>Mail <a href="mailto:a@b.co">a@b.co</a>.</em>'],
        [
            "(www.a.co -www.a.co .www.a.co /www.a.co",
            '(<a href="http://www.a.co">www.a.co</a> -www.a.co .www.a.co /www.a.co',
        ],
        ["_a@b.co_", '<em><a href="mailto:a@b.co">a@b.co</a></em>'],
        [
            "__a_b@c.co__",
            '<strong><a href="mailto:a_b@c.co">a_b@c.co</a></strong>',
        ],
        [
            "[see https://a.com a@b.co](/u)",
            '<a href="/u">see https://a.com a@b.co</a>',
        ],
        [
            "`https://a.com` \\https://b.co",
            '<code>https://a.com</code> \\<a href="https://b.co">https://b.co</a>',
        ],
    ])("reads %j", (markdown, content) => {
        expect(markdownToHtml(markdown)).toBe(paragraph(content));
    });
});

describe("markdownToHtml options", () => {
    it("gives headings the anchors of extractHeadings", () => {
        const markdown =
            "# A *b*\n> ## A b\n- ### ![i](j) Q&amp;A <sup>n</sup>\n\n# !!";
        const html = markdownToHtml({ markdown, includeHeadingIds: true });
        const ids = [...html.matchAll(/ id="([^"]*)"/g)].map((id) => id[1]);

        expect(ids).toEqual(
            extractHeadings(markdown)
                .map(({ anchor }) => anchor)
                .filter((anchor) => anchor !== ""),
        );
        expect(html).toContain("<h1>!!</h1>");
    });

    it("keeps every line break when asked", () => {
        expect(
            markdownToHtml({
                markdown: "a\nb `c\nd` <i\nz>\n\n<div>\nx\n</div>",
                keepLineBreaks: true,
            }),
        ).toBe(
            "<p>a<br />\nb <code>c d</code> &lt;i<br />\nz&gt;</p>\n<p>&lt;div&gt;<br />\nx<br />\n&lt;/div&gt;</p>\n",
        );
    });

    it("passes HTML through when allowed", () => {
        expect(
            markdownToHtml({
                markdown:
                    '<div>\n*a*\n</div>\n\nb <i a="*">c</i> ![<b>d</b>](e)',
                allowHtml: true,
            }),
        ).toBe(
            '<div>\n*a*\n</div>\n<p>b <i a="*">c</i> <img src="e" alt="d" /></p>\n',
        );
    });
});

describe("markdownToHtml of a <br> and an empty comment", () => {
    it.each([
        ["a<br>b<br/>c<BR />d", "<p>a<br />b<br />c<br />d</p>\n"],
        ["*a*<!---->**b**", "<p><em>a</em><strong>b</strong></p>\n"],
        ["<br>\n\na", "<p><br /></p>\n<p>a</p>\n"],
        ["<div>a<br>b</div>", "<p>&lt;div&gt;a<br />b&lt;/div&gt;</p>\n"],
        ["<!---->\n\na", "<p>a</p>\n"],
        ["![a<br>b<!---->c](d)", '<p><img src="d" alt="a\nbc" /></p>\n'],
        ["`<br><!---->`", "<p><code>&lt;br&gt;&lt;!----&gt;</code></p>\n"],
        ["\\<br>", "<p>&lt;br&gt;</p>\n"],
        [
            '<br onclick="a"><brx></br>',
            "<p>&lt;br onclick=&quot;a&quot;&gt;&lt;brx&gt;&lt;/br&gt;</p>\n",
        ],
        // Taking the comment out leaves no tag behind.
        [
            "<scr<!---->ipt>a</scr<!---->ipt>",
            "<p>&lt;script&gt;a&lt;/script&gt;</p>\n",
        ],
    ])("writes %j", (markdown, expected) => {
        expect(markdownToHtml(markdown)).toBe(expected);
    });

    it("shows what htmlToMarkdown writes without a tag as text", () => {
        const table =
            "<table><tr><th>a</th></tr><tr><td>b<br>c</td></tr></table>";
        expect(markdownToHtml(htmlToMarkdown(table))).toContain(
            "<td>b<br />c</td>",
        );
        expect(
            markdownToHtml(
                htmlToMarkdown("<p><em>:</em><strong>*</strong></p>"),
            ),
        ).toBe("<p><em>:</em><strong>*</strong></p>\n");
    });
});

describe("markdownToHtml safety", () => {
    it.each([
        [
            "<script>alert(1)</script>",
            "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>\n",
        ],
        [
            'a <img src=x onerror="b">',
            paragraph("a &lt;img src=x onerror=&quot;b&quot;&gt;"),
        ],
        ['<a href="**x**">', paragraph("&lt;a href=&quot;**x**&quot;&gt;")],
        ["x <!-- y -->", paragraph("x &lt;!-- y --&gt;")],
        [
            '[a](/u "\\"onclick=1")',
            paragraph('<a href="/u" title="&quot;onclick=1">a</a>'),
        ],
        [
            '![" onerror="x](y)',
            paragraph('<img src="y" alt="&quot; onerror=&quot;x" />'),
        ],
        [
            '```a"><b\n```',
            '<pre><code class="language-a&quot;&gt;&lt;b"></code></pre>\n',
        ],
    ])("escapes %j", (markdown, html) => {
        expect(markdownToHtml(markdown)).toBe(html);
    });

    it.each([
        "javascript:alert(1)",
        "JaVaScRiPt:alert(1)",
        "&#x6A;avascript:alert(1)",
        "&#106;&#97;vascript:alert(1)",
        "javascript&colon;alert(1)",
        "javascript\\:alert(1)",
        "<  javascript:alert(1)>",
        "<\u0001javascript:alert(1)>",
        "<java\tscript:alert(1)>",
        "java&#9;script:alert(1)",
        "java&#10;script:alert(1)",
        "java&#13;script:alert(1)",
        "&#32;javascript:alert(1)",
        "VBScript:x",
        "file:///etc/passwd",
        "data:text/html,x",
        "DATA:image/svg+xml;base64,x",
        "data:image/pngx,x",
    ])("drops the address %j everywhere", (address) => {
        const markdown = `[a](${address}) ![b](${address}) [r]\n\n[r]: ${address}`;

        expect(markdownToHtml(markdown)).toBe(
            paragraph('<a>a</a> <img alt="b" /> <a>r</a>'),
        );
        expect(markdownToHtml({ markdown, allowHtml: true })).not.toContain(
            "href",
        );
    });

    it("drops the address of an autolink", () => {
        expect(markdownToHtml("<javascript:alert(1)>")).toBe(
            paragraph("<a>javascript:alert(1)</a>"),
        );
    });

    it.each([
        ["data:image/png;base64,AA", "data:image/png;base64,AA"],
        ["DATA:IMAGE/WEBP,AA", "DATA:IMAGE/WEBP,AA"],
        ["tel:123", "tel:123"],
        ["/javascript:x", "/javascript:x"],
        ["java%09script:x", "java%09script:x"],
        ["&amp;#106;s:x", "&amp;#106;s:x"],
    ])("keeps the address %j", (address, written) => {
        expect(markdownToHtml(`![a](${address})`)).toBe(
            paragraph(`<img src="${written}" alt="a" />`),
        );
    });

    it("does not throw on lone surrogates and NUL", () => {
        expect(markdownToHtml("\uD800\0 [a](\uDC00)")).toBe(
            paragraph('\uD800\uFFFD <a href="%EF%BF%BD">a</a>'),
        );
    });
});

describe("markdownToHtml with a bare address in the text of a link", () => {
    it.each([
        [
            "[http://a.com/my\\_page](/u)",
            '<p><a href="/u">http://a.com/my_page</a></p>\n',
        ],
        ["[http://a.com\\]](/u)", '<p><a href="/u">http://a.com]</a></p>\n'],
        ["[http://a.com/\\*](/u)", '<p><a href="/u">http://a.com/*</a></p>\n'],
        ["[www.a.com&#41;](/u)", '<p><a href="/u">www.a.com)</a></p>\n'],
        [
            "[see http\\://x.com\\[1\\]](/u)",
            '<p><a href="/u">see http://x.com[1]</a></p>\n',
        ],
        [
            "![www.a.com/a\\_b&#41;](/i)",
            '<p><img src="/i" alt="www.a.com/a_b)" /></p>\n',
        ],
        [
            "http://a.com\\]",
            '<p><a href="http://a.com">http://a.com</a>]</p>\n',
        ],
    ])("reads %j", (markdown, html) => {
        expect(markdownToHtml(markdown)).toBe(html);
    });
});

describe("markdownToHtml bare addresses", () => {
    it.each([
        "http://* x",
        "https://-a.co",
        "http://.",
        "npm i react@18.2.0",
        "actions/checkout@v4.1.1",
    ])("links nothing in %j, as on GitHub", (markdown) => {
        expect(markdownToHtml(markdown)).toBe(`<p>${markdown}</p>\n`);
    });
});

describe("markdownToHtml closing marks of a heading", () => {
    it.each([
        ["# a\u00A0#", "<h1>a\u00A0#</h1>\n"],
        ["# a #\u00A0", "<h1>a #</h1>\n"],
        ["# a # \t", "<h1>a</h1>\n"],
        ["# ##", "<h1></h1>\n"],
    ])("reads %j", (markdown, html) => {
        expect(markdownToHtml(markdown)).toBe(html);
    });
});

// The results are those of the CommonMark reference parser.
describe("markdownToHtml as CommonMark reads list items and HTML", () => {
    it.each([
        ["-\n\n  a", "<ul>\n<li></li>\n</ul>\n<p>a</p>\n"],
        ["-   a\n\n    b", "<ul>\n<li>\n<p>a</p>\n<p>b</p>\n</li>\n</ul>\n"],
        ["-   a\n\n  b", "<ul>\n<li>a</li>\n</ul>\n<p>b</p>\n"],
        ["-     a", "<ul>\n<li>\n<pre><code>a\n</code></pre>\n</li>\n</ul>\n"],
        ["<b>\n*a*\n</b>", "<b>\n*a*\n</b>\n"],
        ["<b> a\n*b*", "<p><b> a\n<em>b</em></p>\n"],
        ["a\n<b>\n*c*", "<p>a\n<b>\n<em>c</em></p>\n"],
    ])("renders %j", (markdown, html) => {
        expect(markdownToHtml({ markdown, allowHtml: true })).toBe(html);
    });
});

describe("markdownToHtml as CommonMark pairs emphasis", () => {
    it.each([
        ['a*"b"*', "a*&quot;b&quot;*"],
        ["*a**b*", "<em>a**b</em>"],
        ["*a**b**c*", "<em>a<strong>b</strong>c</em>"],
        ["a***b***c", "a<em><strong>b</strong></em>c"],
        [
            "a******b*********c",
            "a<strong><strong><strong>b</strong></strong></strong>***c",
        ],
        ["*a **b*c**", "<em>a **b</em>c**"],
        ["***a*b", "**<em>a</em>b"],
        ['a_"b"_', "a_&quot;b&quot;_"],
        ['"a"_"b"_"c"', "&quot;a&quot;<em>&quot;b&quot;</em>&quot;c&quot;"],
        ["_(a)_.", "<em>(a)</em>."],
        ["_a_b_c_", "<em>a_b_c</em>"],
        ["😀*a*", "😀<em>a</em>"],
    ])("renders %j", (markdown, content) => {
        expect(markdownToHtml(markdown)).toBe(paragraph(content));
    });

    it("keeps the hard breaks of a task", () => {
        expect(markdownToHtml("- [ ] a  \n  b\\\n  c")).toBe(
            '<ul>\n<li><input type="checkbox" disabled="" /> a<br />\nb<br />\nc</li>\n</ul>\n',
        );
    });

    it("reads a rule with spaces and tabs but no other white space", () => {
        expect(markdownToHtml("- \t-\t-\t")).toBe("<hr />\n");
        expect(markdownToHtml("\u00A0---")).toBe("<p>\u00A0---</p>\n");
    });

    it.each([
        ["=>\tnext", "<p>=&gt;\tnext</p>\n"],
        ["--\t\nb", "<p>--\nb</p>\n"],
        ["a\n==\t", "<h1>a</h1>\n"],
        ["a\n--\t ", "<h2>a</h2>\n"],
    ])(
        "reads the tab after signs that are no marker in %j",
        (markdown, html) => {
            expect(markdownToHtml(markdown)).toBe(html);
        },
    );

    it("measures an item that starts with an empty line from its marker", () => {
        expect(markdownToHtml("-   \n  a")).toBe("<ul>\n<li>a</li>\n</ul>\n");
    });

    it("keeps literal markers in the alternative text of an image", () => {
        expect(markdownToHtml("![a * b_c](/x)")).toBe(
            '<p><img src="/x" alt="a * b_c" /></p>\n',
        );
    });
});
