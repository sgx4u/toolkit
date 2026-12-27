import { describe, expect, it } from "vitest";
import { markdownToHtml } from "../markdown-to-html/markdown-to-html.js";
import { stripMarkdown } from "../strip-markdown/strip-markdown.js";
import { htmlToMarkdown } from "./html-to-markdown.js";

describe("htmlToMarkdown", () => {
    it.each([
        ["", ""],
        ["<h1>Hi</h1><p>A <b>bold</b> move.</p>", "# Hi\n\nA **bold** move."],
        ["<h3>A <em>b</em><br>c</h3><h2> </h2>", "### A *b* c"],
        ["<h2>Learn C #</h2>", "## Learn C \\#"],
        ["<p> a \n <span> b </span> c </p>", "a b c"],
        ["<p>a <b><strong>b </strong></b><del>c</del></p>", "a **b** ~~c~~"],
        ["<p>a<b> </b>b<i></i></p>", "a b"],
        [
            "<p><b>a</b><strong>b</strong> <s>c</s><del>d</del></p>",
            "**ab** ~~cd~~",
        ],
        ["<p><code>x = `1`</code> <kbd></kbd></p>", "`` x = `1` ``"],
        ["a<br>b<br><br>c<br>", "a\\\nb\n\nc"],
        ["<p>a</p><hr><p>b</p>", "a\n\n---\n\nb"],
        ["<div><p>a</p>tail</div>", "a\n\ntail"],
        ["<b><p>a</p><p>b</p></b>", "a\n\nb"],
        ["<custom-x>a <u>b</u></custom-x>", "a b"],
        // A mark does not end inside a link that it does not start in.
        ['<b>x</b><a href="/y"><b>y</b> z</a>', "**x**[**y** z](/y)"],
        ['<b>x </b><a href="/y"><b>y</b> z</a>', "**x** [**y** z](/y)"],
        [
            '<pre><code class="language-ts">let a;\n  b\n</code></pre>',
            "```ts\nlet a;\n  b\n```",
        ],
        ["<pre>```\nx<br>y</pre><pre> </pre>", "````\n```\nx\ny\n````"],
        [
            "<blockquote><p>a</p><p>b</p></blockquote><blockquote></blockquote>",
            "> a\n>\n> b",
        ],
        ["<ul><li>One<ul><li>Two</li></ul></li></ul>", "- One\n  - Two"],
        ["<ol start=9><li>a<li>b<p>c</p></ol>", "9. a\n10. b\n\n    c"],
        ["<ol start=x><li>a</ol>", "1. a"],
        ["<ul><li>a</li><ol><li>b</ol></ul>", "- a\n  1. b"],
        ["<ul>loose<li></li></ul><ul></ul>", "- loose\n- "],
        [
            '<ul><li><input type="checkbox" checked> a<li><p><input type=checkbox> b</p></ul>',
            "- [x] a\n- [ ] b",
        ],
        [
            '<table><caption>T</caption><thead><tr><th align="right">a</th><th style="text-align: center">b</th></tr></thead><tbody><tr><td>x|y</td><td><p>1</p><br><p>2</p></td></tr><tr><td>z</td></tr></tbody></table>',
            "T\n\n| a | b |\n| --: | :-: |\n| x\\|y | 1<br>2 |\n| z |",
        ],
        [
            "<table><tr><td colspan=2>a<tr><td>b<td><table><tr><td>c</table></table>",
            "| a |  |\n| --- | --- |\n| b | c |",
        ],
        ["<table><tr><td></table>", ""],
        [
            '<a href="/a" title="A &quot;b&quot;">this</a>',
            '[this](/a "A \\"b\\"")',
        ],
        ["<p>Hi!<a href=/x>there</a></p>", "Hi\\![there](/x)"],
        ["<p>a<a href=/x> b </a>c</p>", "a [b](/x) c"],
        ['<a href="/x"><div>card</div></a>', "[card](/x)"],
        ["<a href='/a b_(c)'>x</a>", "[x](/a%20b_(c))"],
        ["<a href='/a)'>x</a>", "[x](/a%29)"],
        ["<a href=/x></a><a name=y>z</a>", "z"],
        ['<a href="javascript:alert(1)">x</a>', "x"],
        ['<a href="javascript://[%0aalert(1)">x</a>', "x"],
        ['<a href="JavaScript://a b/%0aalert(1)">x</a>', "x"],
        ['<a href="&#1;java&#10;script://[x">x</a>', "x"],
        ['<img alt="i" src="data://[,x">', "i"],
        ['<a href=" JAVA&#9;SCRIPT:alert(1)">x</a>', "x"],
        ['<a href="vbscript:x">x</a><a href="data:text/html,y">y</a>', "xy"],
        ['<img src="i.png" alt="Logo">', "![Logo](i.png)"],
        ['<img src="data:image/png;base64,AA" alt="d"><img alt="n">', "dn"],
        [
            "<script>x</script><style>y</style><!--z--><svg>s</svg><title>t</title>ok",
            "ok",
        ],
        [
            "<p>snake_case, 2 * 3, (a) and # 1</p>",
            "snake_case, 2 * 3, (a) and # 1",
        ],
        [
            "<p>*a* _b_ [c] `d` ~~e~~</p>",
            "\\*a\\* \\_b\\_ \\[c\\] \\`d\\` \\~\\~e\\~\\~",
        ],
        [
            "<p>&lt;b&gt; &amp;amp; a &lt; b C:\\dir \\*</p>",
            "\\<b> \\&amp; a < b C:\\dir \\\\\\*",
        ],
        [
            "<p># not</p><p>- no</p><p>1. no</p><p>&gt; no</p><p>---</p>",
            "\\# not\n\n\\- no\n\n1\\. no\n\n\\> no\n\n\\---",
        ],
    ])("converts %j", (html, expected) => {
        expect(htmlToMarkdown(html)).toBe(expected);
    });

    it("resolves addresses against baseUrl", () => {
        const html = '<a href="docs">d</a><a href="http://[">bad</a>';

        expect(
            htmlToMarkdown({ html, baseUrl: "https://example.com/a/" }),
        ).toBe("[d](https://example.com/a/docs)[bad](http://[)");
    });

    it("keeps addresses when baseUrl is not an address", () => {
        expect(
            htmlToMarkdown({ html: "<a href=/x>x</a>", baseUrl: "nope" }),
        ).toBe("[x](/x)");
    });

    it("leaves out images and listed elements, from frozen input", () => {
        const input = Object.freeze({
            html: "<nav>menu</nav><p>a<img src=i.png alt=b><FOOTER>f</FOOTER></p><ul><nav>n</nav><li>c</ul>",
            includeImages: false,
            ignoreTags: Object.freeze(["NAV", "footer"]),
        });

        expect(htmlToMarkdown(input)).toBe("a\n\n- c");
    });

    it("works with the documented calls", () => {
        expect(
            htmlToMarkdown({
                html: '<a href="/docs">Docs</a>',
                baseUrl: "https://example.com",
            }),
        ).toBe("[Docs](https://example.com/docs)");
    });

    it("stops indenting past 20 levels", () => {
        const output = htmlToMarkdown(
            `${"<ul><li>a".repeat(40)}${"<blockquote>".repeat(40)}b`,
        );

        expect(output.length).toBeLessThan(2000);
    });
});

describe("htmlToMarkdown line breaks and GitHub code", () => {
    it("writes br in a table cell as br", () => {
        const html =
            "<table><tr><th>a</th></tr><tr><td><br>x <br> y<br/>z<br></td></tr></table>";

        expect(htmlToMarkdown(html)).toBe("| a |\n| --- |\n| x<br>y<br>z |");
    });

    it.each([
        ["highlight-source-ts", "ts"],
        ["highlight-source-shell", "shell"],
        ["highlight-text-html-basic", "html"],
        ["highlight-source-c++", "c++"],
    ])("reads the language of %s", (scope, language) => {
        const html = `<div class="highlight ${scope} notranslate"><pre>a</pre></div>`;

        expect(htmlToMarkdown(html)).toBe(`\`\`\`${language}\na\n\`\`\``);
    });

    it("does not carry the language past its wrapper", () => {
        const html =
            '<div class="highlight-source-ts"><pre>a</pre></div><pre>b</pre>';

        expect(htmlToMarkdown(html)).toBe("```ts\na\n```\n\n```\nb\n```");
    });
});

describe("htmlToMarkdown tables and marks", () => {
    it("leaves a cell empty under a rowspan", () => {
        const html =
            "<table><tr><th>Name</th><th>Year</th><th>Win</th></tr>" +
            "<tr><td rowspan=2>Ann</td><td>2020</td><td rowspan=2>no</td></tr>" +
            "<tr><td>2021</td></tr></table>";
        expect(htmlToMarkdown(html)).toBe(
            "| Name | Year | Win |\n| --- | --- | --- |\n| Ann | 2020 | no |\n|  | 2021 |  |",
        );
    });

    it.each([
        ["<p><strong>Note:</strong>text</p>", "**Note**:text"],
        ["<p><strong>100%</strong>sure</p>", "**100**%sure"],
        ["<p>ab<strong>.cd</strong></p>", "ab.**cd**"],
        ["<p><i>a</i><i>b</i></p>", "*ab*"],
        ["<p><b>a</b><span><b>b</b></span></p>", "**ab**"],
        ["<p><b><i>Note:</i></b>text</p>", "***Note***:text"],
        ["<p><span><b>Name:</b></span><span>Ada</span></p>", "**Name**:Ada"],
        ["<p><i>x y</i><b>[</b></p>", "*x y*\\["],
        ["<p><b>(see)</b> below</p>", "**(see)** below"],
        ["<p><b><a href=/u>a</a></b>s</p>", "[**a**](/u)s"],
        ["<p>~<s>a</s></p>", "\\~~~a~~"],
    ])("writes marks that Markdown reads in %j", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it("sets a nested list that does not start at 1 apart", () => {
        expect(
            htmlToMarkdown("<ol><li>a<ol start=5><li>b</li></ol></li></ol>"),
        ).toBe("1. a\n\n   5. b");
    });
});

describe("htmlToMarkdown of a large page", () => {
    it.each([
        ["blocks in one element", `<div>${"<p>a</p>".repeat(150_000)}</div>`],
        ["lines in one paragraph", `<p>${"a<br><br>".repeat(150_000)}</p>`],
        [
            "paragraphs in a caption",
            `<table><caption>${"<p>a</p>".repeat(150_000)}</caption></table>`,
        ],
    ])(
        "converts 150,000 %s",
        (_, html) => {
            expect(htmlToMarkdown(html).split("\n\n")).toHaveLength(150_000);
        },
        30_000,
    );
});

describe("htmlToMarkdown against what Markdown would read", () => {
    it.each([
        // A character reference in an address or a title is not decoded.
        [
            '<a href="javascript&amp;colon;x">x</a>',
            "[x](javascript&amp;colon;x)",
        ],
        ['<a href="java&amp;Tab;script:x">x</a>', "[x](java&amp;Tab;script:x)"],
        ['<img src="data&amp;colon;x" alt="d">', "![d](data&amp;colon;x)"],
        ['<a href="/u" title="&amp;copy;">x</a>', '[x](/u "\\&copy;")'],
        ["<a href='/a`b'>x</a>", "[x](/a%60b)"],
        // Text at the start of a line.
        ["<p>\n * Required field</p>", "\\* Required field"],
        ["<ul><li>--</li></ul>", "- \\--"],
        ["<p>Total<br>--</p>", "Total\\\n\\--"],
        ["<p>a|b<br>|-|-|</p>", "a|b\\\n\\|-|-|"],
        ["<p>a<br>:--</p>", "a\\\n\\:--"],
        // Neighbouring code, and code that a dropped mark leaves side by side.
        ["<p><kbd>Ctrl</kbd><kbd>C</kbd></p>", "`CtrlC`"],
        ["<p><code>a</code><b><code>b</code></b>c</p>", "`ab`c"],
        ["<p><code>a`</code><b><code>b</code></b>c</p>", "`` a` ``<!---->`b`c"],
        ["<p><code>! </code>a</p>", "`!` a"],
        ['<code><a href="/f">f()</a></code>', "[`f()`](/f)"],
        // A mark around a paragraph break.
        ["<b>Title<br><br>Body</b>", "**Title**\n\n**Body**"],
        [
            '<a href="/u"><em>one<br><br>two</em></a>',
            "[*one*](/u)\n\n[*two*](/u)",
        ],
        ["<p><b>a<br></b>b</p>", "**a**\\\nb"],
        ["<p>a<del>c<br></del>b</p>", "a~~c~~\\\nb"],
        ["<p><b>!<br>(</b>word</p>", "**!**\\\n(word"],
        ["<p>a<b>\\b</b></p>", "a\\\\**b**"],
        // Marks and literal signs beside each other.
        ["<p><em> * a</em></p>", "*\\* a*"],
        ["<p>~5 to <del>~10</del></p>", "\\~5 to ~~\\~10~~"],
        ["<p><del><em>a</em></del>b</p>", "*a*b"],
        // Blocks beside each other.
        ["<ul><li><hr></li></ul>", "- ***"],
        ["<ul><li>a<ul><li></li></ul></li></ul>", "- a\n\n  - "],
        ["<ul><li>a</li></ul><ul><li>b</li></ul>", "- a\n\n+ b"],
        ["<ol><li>a</li></ol><ol start=3><li>b</li></ol>", "1. a\n\n3) b"],
        [
            "<ul><li>a</li></ul><div><ul><li>b</li></ul><ul><li>c</li></ul></div>",
            "- a\n\n+ b\n\n- c",
        ],
        [
            "<ol><li>a</li></ol><div><section><ol><li>b</li></ol></section><ol><li>c</li></ol></div>",
            "1. a\n\n1) b\n\n1. c",
        ],
        // Images in code.
        ['<p><code>a<img src="i.png" alt="b"></code></p>', "`a`![b](i.png)"],
        ['<p><kbd><img alt="Enter"></kbd></p>', "Enter"],
        ['<pre><img src="i.png" alt=":)"> hi</pre>', "```\n:) hi\n```"],
        // Bare addresses stay as they are and link to themselves.
        ["<p>mail john@foo-.com now</p>", "mail john@foo-.com now"],
        ["<p>a@b-c.co</p>", "<a@b-c.co>"],
        [
            "<p>www.x.com/a_(b\\)</p>",
            "[www.x.com/a\\_(b\\\\)](http://www.x.com/a_(b%5C))",
        ],
        [
            "<p>See https://github.com/a/b/blob/main/__init__.py now</p>",
            "See <https://github.com/a/b/blob/main/__init__.py> now",
        ],
        [
            "<p>https://en.wikipedia.org/wiki/_Test_</p>",
            "<https://en.wikipedia.org/wiki/_Test_>",
        ],
        ["<p>https://x.io/?ids[]=1</p>", "<https://x.io/?ids[]=1>"],
        ["<p>(http://x.io/a_(b)).</p>", "(<http://x.io/a_(b)>)."],
        ["<p>www.x.io/_b</p>", "[www.x.io/\\_b](http://www.x.io/_b)"],
        [
            "<p>www.x.io/~a~&amp;copy;</p>",
            "[www.x.io/\\~a\\~&copy](http://www.x.io/~a~&copy);",
        ],
        ["<p>See www.x.io/a.</p>", "See www.x.io/a."],
        ["<p>_a@x.io</p>", "<_a@x.io>"],
        ["<p>*a_b@x.co.uk*</p>", "\\*<a_b@x.co.uk>\\*"],
        ["<p>pkg@1.2.3 and a@b</p>", "pkg@1.2.3 and a@b"],
        ['<a href="/u">https://x.io/_a</a>', "[https://x.io/\\_a](/u)"],
        // Code that ends in a backslash keeps its closing backtick.
        ["<p><b><code>C:\\</code></b>drive</p>", "`C:\\`drive"],
        ["<p><em><code>\\n\\</code></em>a</p>", "`\\n\\`a"],
        [
            "<p><code>a\\</code><b><code>x`y</code></b>z</p>",
            "`a\\`<!---->``x`y``z",
        ],
        // Three markers in a row would be a rule.
        [
            "<ul><li><ul><li><ul><li></li><li>x</li></ul></li></ul></li></ul>",
            "-\n  - - \n    - x",
        ],
        [
            "<ul><li>a</li></ul><ul><li><ul><li><ul><li></li></ul></li></ul></li></ul>",
            "- a\n\n+\n  - - ",
        ],
        // A label cannot start a link definition.
        ['<a href="/u"><code>a]:</code></a>', "[a\\]:](/u)"],
        ['<a href="/u"><code>a]</code>: b</a>', "[`a]`: b](/u)"],
        [
            '<a href="/u"><code>a]</code><b><code>:b</code></b>c</a>',
            "[a\\]`:b`c](/u)",
        ],
        ['<a href="/u"><code>string[]</code></a>', "[`string[]`](/u)"],
        // A mark left out after it does not stop a mark from closing.
        [
            '<p><b>注:</b><del>詳細は<a href="/d">こちら</a></del>です</p>',
            "**注:**<!---->詳細は[こちら](/d)です",
        ],
        [
            "<p><b>Note:</b><del><em>see</em></del>now</p>",
            "**Note:**<!---->*see*now",
        ],
        // A dropped mark does not join a character reference.
        ["<b>&amp;</b>copy;", "&<!---->copy;"],
        ["<b>&amp;co</b>py;", "**&co**py;"],
    ])("converts %j", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it("keeps at most 100 columns in every row", () => {
        const row = `<tr>${"<td>a</td>".repeat(150)}</tr>`;
        const lines = htmlToMarkdown(`<table>${row}${row}</table>`).split("\n");

        expect(lines.map((line) => line.split("|").length - 2)).toEqual([
            100, 100, 100,
        ]);
    });

    it("converts long runs of marks in linear time", () => {
        const stars = "*".repeat(100_000);
        const started = performance.now();
        htmlToMarkdown(`<b><code>${stars}x</code></b>y`);
        htmlToMarkdown(`<b><a href="/${stars}">x</a> x</b>y`);
        htmlToMarkdown(`<p>${"-".repeat(100_000)}x</p>`);
        htmlToMarkdown(`<b>${"\\".repeat(100_000)}</b>y`);

        expect(performance.now() - started).toBeLessThan(2000);
    });

    it.each([
        [
            "<p>www.example.com<br>x</p>",
            "[www.example.com](http://www.example.com)\\\nx",
        ],
        [
            "<p>See [www.example.com] now</p>",
            "See \\[[www.example.com](http://www.example.com)\\] now",
        ],
        [
            "<p>www.example.com*</p>",
            "[www.example.com](http://www.example.com)\\*",
        ],
        [
            '<p>www.example.com<a href="/y">y</a></p>',
            "[www.example.com](http://www.example.com)[y](/y)",
        ],
        ["<p>See www.example.com, or not</p>", "See www.example.com, or not"],
        ["<p><b>www.example.com</b> is up</p>", "**www.example.com** is up"],
    ])("keeps the end of the bare address in %s", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it("leaves out ignored checkboxes and cells", () => {
        expect(
            htmlToMarkdown({
                html: '<ul><li><input type="checkbox" checked> a</li></ul>',
                ignoreTags: ["input"],
            }),
        ).toBe("- a");
        expect(
            htmlToMarkdown({
                html: "<table><tr><th>A</th></tr><tr><td>1</td></tr></table>",
                ignoreTags: ["td"],
            }),
        ).not.toContain("1");
    });

    it("starts a list with an empty start at 1", () => {
        expect(htmlToMarkdown('<ol start=""><li>a</li></ol>')).toBe("1. a");
    });
});

describe("htmlToMarkdown of struck text that ends in a backslash", () => {
    it("escapes the tilde after it", () => {
        expect(htmlToMarkdown("<s>a\\~</s>")).toBe("~~a\\\\\\~~~");
    });
});

describe("htmlToMarkdown at the edge of a mark or a link", () => {
    it.each([
        [
            "<p><i>b <s>a</s><br></i><s>~}</s></p><h2>Next</h2>",
            "*b ~~a~~*\\\n~~\\~}~~\n\n## Next",
        ],
        ["<p>x<s>a~<br></s>y</p>", "x~~a\\~~~\\\ny"],
        ["<p><s>approx ~.</s>x</p>", "~~approx \\~~~.x"],
        ["<p>\\~<s>x</s></p>", "\\\\\\~~~x~~"],
    ])("escapes a literal ~ beside struck text in %s", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it("keeps a ! in front of a www. link from making an image", () => {
        expect(htmlToMarkdown("<p>Hi!www.a.com<b>x</b></p>")).toBe(
            "Hi\\![www.a.com](http://www.a.com)**x**",
        );
    });
});

describe("htmlToMarkdown of a character reference after a www address", () => {
    it("writes a link when the address alone would take in the escape", () => {
        expect(htmlToMarkdown("<p>www.a.co/?q&amp;copy;</p>")).toBe(
            "[www.a.co/?q&copy](http://www.a.co/?q&copy);",
        );
    });
});

describe("htmlToMarkdown of a literal mark at an edge", () => {
    it("escapes a literal mark left at the edge of a mark", () => {
        expect(htmlToMarkdown("<p>x<b>a * +</b>y</p>")).toBe("x**a \\*** +y");
        expect(htmlToMarkdown("<p>x<b>+ * a</b>y</p>")).toBe("x+ **\\* a**y");
        expect(htmlToMarkdown("<p>x<i>a ** +</i>y</p>")).toBe("x*a \\*\\** +y");
        expect(htmlToMarkdown("<p><s>a\\</s>~</p>")).toBe("~~a\\\\~~\\~");
    });

    it("escapes a last `#` of a heading only after a space", () => {
        expect(htmlToMarkdown("<h2>www.example.com#</h2>")).toBe(
            "## www.example.com#",
        );
        expect(htmlToMarkdown("<h2>C#</h2>")).toBe("## C#");
        expect(htmlToMarkdown("<h2>a ##</h2>")).toBe("## a #\\#");
        expect(htmlToMarkdown("<h2>#</h2>")).toBe("## \\#");
    });
});

describe("htmlToMarkdown with a www. that no address follows", () => {
    it.each([
        "(see www.)",
        "Addresses start with www...",
        "What is www.?",
        "Use WWW., not ftp.",
    ])("writes %j as it is", (text) => {
        expect(htmlToMarkdown(`<p>${text}</p>`)).toBe(text);
    });
});

describe("htmlToMarkdown with the code blocks sites write", () => {
    it.each([
        ["a div per line", "<pre><div>a</div><div>b</div></pre>"],
        [
            "divs in code",
            '<pre><code><div class="cm-line">a</div><div class="cm-line">b</div></code></pre>',
        ],
        [
            "a br at the end of each div",
            "<pre><div>a<br></div><div>b<br></div></pre>",
        ],
        ["list items", "<pre><ol><li>a</li><li>b</li></ol></pre>"],
        ["paragraphs", "<pre><p>a</p><p>b</p></pre>"],
        ["newlines in spans", "<pre><span>a</span>\n<span>b</span>\n</pre>"],
        ["br", "<pre>a<br>b<br></pre>"],
        [
            "line spans",
            '<pre><code><span class="line">a</span><span class="line">b</span></code></pre>',
        ],
        [
            "line spans with newlines",
            '<pre><span class="line">a</span>\n<span class="line">b</span></pre>',
        ],
        ["a code per line", "<pre><code>a</code><code>b</code></pre>"],
        [
            "table rows with empty number cells",
            '<pre><table>\n <tbody>\n <tr><td data-line-number="1"></td><td>a</td></tr>\n <tr><td></td><td>b</td></tr>\n </tbody>\n</table></pre>',
        ],
        [
            "a line-number column",
            '<pre><code><table><tr><td class="rouge-gutter gl"><pre class="lineno">1\n2\n</pre></td><td><pre>a\nb\n</pre></td></tr></table></code></pre>',
        ],
        [
            "numbers in each line",
            '<pre><span class="linenos">1</span>a\n<span class="react-syntax-highlighter-line-number">2</span>b</pre>',
        ],
        [
            "a gutter div in each line",
            '<pre><div><div class="gutter"><div class="ln">1</div></div><div>a</div></div><div><div class="gutter">2</div><div>b</div></div></pre>',
        ],
        [
            "a table of line numbers around the code",
            '<table><tr><td class="lntd"><pre><code><span class="lnt">1\n</span><span class="lnt">2\n</span></code></pre></td><td class="lntd"><pre><code>a\nb</code></pre></td></tr></table>',
        ],
        [
            "a number column of br",
            '<table><tr><td><pre><span class="line">1</span><br><span class="line">2</span><br></pre></td><td><pre>a<br>b<br></pre></td></tr></table>',
        ],
    ])("keeps the lines of %s", (_, html) => {
        expect(htmlToMarkdown(html)).toBe("```\na\nb\n```");
    });

    it.each([
        ["<pre><div>a</div><div><br></div><div>b</div></pre>", "a\n\nb"],
        ["<pre><table><tr><td>a</td><td>b</td></tr></table></pre>", "a\tb"],
        ['<pre><span class="ln">ln(2)</span></pre>', "ln(2)"],
        ['<pre class="line-numbers">1\n2</pre>', "1\n2"],
    ])("reads %s", (html, code) => {
        expect(htmlToMarkdown(html)).toBe(`\`\`\`\n${code}\n\`\`\``);
    });

    it("keeps a table whose first column is not line numbers", () => {
        const html =
            "<table><tr><td><pre>x</pre></td><td><pre>y</pre></td></tr></table>";

        expect(htmlToMarkdown(html)).toBe("| x | y |\n| --- | --- |");
    });

    it("numbers an ordered list from the value of an item", () => {
        const html =
            '<ol><li value="5">a</li><li>b</li><li value="">c</li></ol>';

        expect(htmlToMarkdown(html)).toBe("5. a\n6. b\n7. c");
    });
});

describe("htmlToMarkdown limits on repeats", () => {
    it("links a long address in the first paragraphs only", () => {
        const href = `/${"a".repeat(60_000)}`;
        const written = htmlToMarkdown(
            `<a href="${href}">x<br><br>y<br><br>z</a>`,
        );

        expect(written).toBe(`[x](${href})\n\n[y](${href})\n\nz`);
    });

    it("keeps addresses relative once a long base is too much", () => {
        const baseUrl = `https://a.co/${"b".repeat(60_000)}/`;
        const written = htmlToMarkdown({
            html: "<a href=c>c</a> <a href=d>d</a>",
            baseUrl,
        });

        expect(written).toBe(`[c](${baseUrl}c) [d](d)`);
    });

    it("gives a long wrapper language to the first blocks only", () => {
        const language = "a".repeat(60_000);
        const written = htmlToMarkdown(
            `<div class="highlight-source-${language}"><pre>1</pre><pre>2</pre></div>`,
        );

        expect(written).toBe(
            `\`\`\`${language}\n1\n\`\`\`\n\n\`\`\`\n2\n\`\`\``,
        );
    });
});

describe("htmlToMarkdown where a bare address ends", () => {
    it.each([
        ["Go to “http://example.com”.", "Go to “<http://example.com>”."],
        [
            "详见 http://a.com/x，然后重启。",
            "详见 <http://a.com/x>，然后重启。",
        ],
        ["http://a.com，说明", "<http://a.com>，说明"],
        ["«http://a.com»", "«<http://a.com>»"],
        ["http://a.com/…", "<http://a.com/>…"],
        ["‘http://a.com/x’", "‘<http://a.com/x>’"],
        ["请访问https://a.com下载2.0版本", "请访问<https://a.com>下载2.0版本"],
        ["详见http://localhost查看", "详见<http://localhost>查看"],
        ["http://www.abc中文.com/a", "<http://www.abc中文.com/a>"],
        ["http://a.com/中文/页", "<http://a.com/中文/页>"],
        ["http://a.com/O’Neill_", "<http://a.com/O’Neill_>"],
        ["见 www.a.com，然后", "见 [www.a.com](http://www.a.com)，然后"],
        ["“www.a.com”", "“[www.a.com](http://www.a.com)”"],
    ])("reads %j", (text, markdown) => {
        expect(htmlToMarkdown(`<p>${text}</p>`)).toBe(markdown);
    });

    it("ends one in a heading", () => {
        expect(htmlToMarkdown("<h2>（见 http://a.com/x）</h2>")).toBe(
            "## （见 <http://a.com/x>）",
        );
    });
});

describe("htmlToMarkdown before an escape a bare address would take", () => {
    const image = "&lt;img src=x onerror=alert(1)&gt;";
    const shown = "&lt;img src=x onerror=alert(1)&gt;";

    it.each([
        "www.",
        "see www.",
        "WWW.",
        "www.'",
        "www.)",
        "www.*",
        "http://",
        "http://.",
        "http://*",
    ])("keeps the tag after %j as text", (start) => {
        for (const [open, close] of [
            ["<p>", "</p>"],
            ["<h2>", "</h2>"],
            ["<table><tr><td>", "</td></tr></table>"],
            ['<a href="/u">', "</a>"],
        ]) {
            const markdown = htmlToMarkdown(`${open}${start}${image}${close}`);
            const html = markdownToHtml({ markdown, allowHtml: true });
            expect(html).toContain(`${start}${shown}`);
            expect(html).not.toContain("<img");
        }
    });

    it.each([
        [`<p>www.${image}</p>`, "www\\.\\<img src=x onerror=alert(1)>"],
        ["<p>ftp://&lt;b&gt;</p>", "ftp\\://\\<b>"],
        ["<p>http://`a</p>", "http\\://\\`a"],
        [
            `<p>www<b>.${image}</b></p>`,
            "www<!---->.**\\<img src=x onerror=alert(1)>**",
        ],
        [
            `<p>[http<i>.WWW..${image}</i></p>`,
            "\\[http.*WWW\\..\\<img src=x onerror=alert(1)>*",
        ],
        ["<p>the www. and http:// starts</p>", "the www. and http:// starts"],
    ])("converts %j", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });
});

describe("htmlToMarkdown at the start and around code", () => {
    it.each([
        [
            "<hr><p>Note: keep this</p><hr><p>after</p>",
            "***\n\nNote: keep this\n\n---\n\nafter",
        ],
        ["<p>+++</p><p>keep this</p><p>+++</p>", "\\+++\n\nkeep this\n\n+++"],
        ["<code>!</code><b><code>[</code></b>a", "`![`a"],
        ["&lt;=<code>@a&gt;</code>", "\\<=`@a>`"],
    ])("converts %j", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it("loses nothing to front matter", () => {
        const markdown = htmlToMarkdown("<hr><p>Note: a</p><hr><p>b</p>");
        expect(stripMarkdown(markdown)).toBe("Note: a\n\nb");
    });
});

describe("htmlToMarkdown after the start of an address", () => {
    it.each([
        "http://* and https://*",
        "www.*",
        "http://*.",
        "www.\\",
        "http://\\",
        "www._",
        "www.~",
        "http://&amp;",
    ])("shows %j as it is", (text) => {
        const html = markdownToHtml(htmlToMarkdown(`<p>${text}</p>`));
        expect(html.replaceAll(/<[^>]*>/g, "").trim()).toBe(text);
    });

    it("escapes no address that stands behind the escaped mark", () => {
        expect(htmlToMarkdown("<p>*www.a.co</p>")).toBe("\\*www.a.co");
    });
});

describe("htmlToMarkdown attributes and small forms", () => {
    it.each([
        ['<pre class="language-js">a</pre>', "```js\na\n```"],
        ['<pre class="language-föö">a</pre>', "```föö\na\n```"],
        ['<ol start="1.5"><li value="-2">a</li></ol>', "1. a"],
        ["<ol><li><hr></li></ol>", "1. ---"],
        ["<ol reversed><li>a</li><li>b</li></ol>", "1. a\n2. b"],
        ["<menu><li>a</li></menu>", "- a"],
        ['<ul><li><input type="text"> a</li></ul>', "- a"],
        [
            '<ul><li>\n<label><input type="checkbox" checked> a</label></li></ul>',
            "- [x] a",
        ],
        ["<del>a<b>a</b></del><b>b)</b>a", "~~a**a**~~<!---->b)a"],
        ["<del>a.</del><i>b</i>", "~~a.~~*b*"],
        ["<del>a*</del><em>b<code>x</code></em>y", "~~a\\*~~<!---->b`x`y"],
        ["<p>b<code> c </code>d</p>", "b `c` d"],
        ["<p>'a@b.co</p>", "'<a@b.co>"],
        ["<p>*@b.co</p>", "\\*@b.co"],
        ["<s>www.a.co~</s>", "~~[www.a.co](http://www.a.co)\\~~~"],
        ["<p>www.~~</p>", "www\\.\\~\\~"],
        ['<a href="a)(b">x</a>', "[x](a%29%28b)"],
        [
            '<table><tr><td align="justify">a</td><td align="left">b</td><td align="center">c</td><td align="right">d</td></tr></table>',
            "| a | b | c | d |\n| --- | :-- | :-: | --: |",
        ],
    ])("converts %j", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it("leaves an empty cell for a row span in the last column", () => {
        expect(
            htmlToMarkdown("<table><tr><td>a<td rowspan=2>b<tr><td>c</table>"),
        ).toBe("| a | b |\n| --- | --- |\n| c |  |");
    });

    it("leaves out ignored elements inside pre", () => {
        expect(
            htmlToMarkdown({
                html: "<pre>a<button>Copy</button></pre>",
                ignoreTags: ["button"],
            }),
        ).toBe("```\na\n```");
    });
});

describe("htmlToMarkdown of bold and italic inside each other", () => {
    it.each([
        // The second bold would close the outer mark.
        ["<i><b>H</b>yper<b>T</b>ext</i>", "***H**yperText*"],
        ["<b><i>N</i>A<i>S</i>A</b>", "***N*ASA**"],
        ["<i><b>b</b>:<b>:</b></i>", "***b**::*"],
        ["<b>a</b><i>b<b>c</b>d</i>", "**a***bcd*"],
        ["<i><b>a</b>b<del>c<b>d</b></del></i>", "***a**b~~cd~~*"],
    ])("leaves out the mark that would be misread in %j", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it.each([
        ["<i>foo<b>bar</b>baz</i>", "*foo**bar**baz*"],
        ["<i><b>a</b> and <b>c</b></i>", "***a** and **c***"],
        ["<i><b>a</b>:<b>b</b></i>", "***a**:**b***"],
        ["a<i>,<b>b</b></i>", "a,***b***"],
        ["a<i>:<b>(b</b></i>", "a:***(b***"],
        ["<i>x.</i><b>_<i>-k</i>_</b>", "*x.*<!---->**\\_*-k*\\_**"],
        ['<i><b>a</b>b<a href="/u">c<b>d</b></a></i>', "***a**b[c**d**](/u)*"],
    ])("keeps both marks in %j", (html, markdown) => {
        expect(htmlToMarkdown(html)).toBe(markdown);
    });

    it("shows the text of nested marks in every order", () => {
        const tags = ["b", "i", "del"];
        const texts = ["a", ":", " c", "é."];
        const inner = tags.flatMap((tag) =>
            texts.map((text) => `<${tag}>${text}</${tag}>`),
        );
        for (const outer of ["b", "i"]) {
            for (const first of inner) {
                for (const second of inner) {
                    for (const middle of ["x", "-", " "]) {
                        const html = `<${outer}>${first}${middle}${second}y</${outer}>z`;
                        const read = stripMarkdown(htmlToMarkdown(html));
                        expect([html, read.replaceAll(/\s/g, "")]).toEqual([
                            html,
                            html.replaceAll(/<[^>]*>|\s/g, ""),
                        ]);
                    }
                }
            }
        }
    });
});

describe("htmlToMarkdown a mark after a literal backslash", () => {
    it.each([
        // The inner `*` would close the bold, so it is left out.
        ["<i>\\</i><b>)<i>)</i></b>", "*\\\\***))**"],
        ["b<b>&lt;><i>\\</i></b><i>></i>", "b<>*\\\\*<!---->*>*"],
    ])("writes %j", (html, expected) => {
        expect(htmlToMarkdown(html)).toBe(expected);
    });
});

describe("htmlToMarkdown list content outside an item", () => {
    it.each([
        ["<ul># x<li>a</li></ul>", "- \\# x\n- a"],
        ["<ul>> x</ul>", "- \\> x"],
        ["<ol><li>a</li>2. b</ol>", "1. a\n1. 2\\. b"],
        ["<ul><li>a</li><b>x</b></ul>", "- a\n\n  **x**"],
        ['<ul><li>a</li><a href="/x"><li>b</li></a></ul>', "- a\n\n  [b](/x)"],
        ["<ul><li>a</li><ul><li>b</li></ul></ul>", "- a\n  - b"],
        ["<ul><li>a</li><ol start=3><li>b</li></ol></ul>", "- a\n\n  3. b"],
        ["<ul><ul><ul><li>a</li></ul></ul></ul>", "- a"],
        ["<ul><ul><li>a</li></ul><li>b</li></ul>", "- a\n\n+ b"],
        ["<ul><b>T</b><li>a</li></ul>", "**T**\n\n- a"],
        ["<ul><li>a</li><ul><li></li></ul></ul>", "- a\n\n  - "],
    ])("writes %j", (html, expected) => {
        expect(htmlToMarkdown(html)).toBe(expected);
    });
});
