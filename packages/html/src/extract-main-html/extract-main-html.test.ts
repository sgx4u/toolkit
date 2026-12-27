import { describe, expect, it } from "vitest";
import { stripHtml } from "../strip-html/strip-html.js";
import { extractMainHtml } from "./extract-main-html.js";

const paragraph =
    "The quick brown fox jumps over the lazy dog, and then it sits down to rest in the shade of a tree.";
const menu =
    '<nav><ul><li><a href="/">Home</a></li><li><a href="/about">About the people who write here</a></li></ul></nav>';

/** The readable text of the main content. */
function read(html: string): string | undefined {
    const content = extractMainHtml(html);

    return content === undefined ? undefined : stripHtml(content);
}

describe("extractMainHtml", () => {
    it.each([
        "post tag-social-media",
        "post category-newsletter",
        "post has-comments",
        "hentry tag-share",
        "product product_cat-banner product_tag-sale",
    ])("does not read what a post is about from class %j", (name) => {
        const article = `<article class="${name}"><p>${"Real article text here. ".repeat(10)}</p></article>`;
        const comments = `<section class="comments"><p>${"Reader reply words. ".repeat(40)}</p></section>`;

        expect(extractMainHtml(`<main>${article}</main>${comments}`)).toBe(
            article,
        );
    });

    it("reads no word out of a generated class name", () => {
        const others = `<p>${paragraph}</p>`.repeat(3);
        const page = (attribute: string): string =>
            `<div><p ${attribute}>First words. ${paragraph}</p>${others}</div>`;

        for (const name of ["css-4ad2x", "Box_wrap__3ad9Q", "a1nav"]) {
            const html = page(`class="${name}"`);
            expect(extractMainHtml(html)).toBe(html);
        }
        for (const name of ["ad2", "sidebar-1", "post_ads", "mainMenu"]) {
            expect(read(page(`class="${name}"`))).not.toContain("First words");
        }
    });

    it("takes the main element, or the one article in it", () => {
        expect(
            extractMainHtml(`${menu}<main id="x"><p>Short.</p></main>`),
        ).toBe('<main id="x"><p>Short.</p></main>');
        expect(
            read(
                `<main><article><h1>Title</h1><p>${paragraph}</p></article><p>More posts</p></main>`,
            ),
        ).toBe(`Title\n${paragraph}`);
        expect(
            read(
                `<main><p>${paragraph}</p><article><p>Short.</p></article></main>`,
            ),
        ).toBe(`${paragraph}\nShort.`);
        expect(
            read(`<div role="main"><p>Short.</p></div><p>${paragraph}</p>`),
        ).toBe("Short.");
    });

    it("takes the only article of a page without a main element", () => {
        expect(
            read(
                `<header><h1>Site</h1></header>${menu}<article><header><h1>Title</h1></header><p>${paragraph}</p><aside>A note.</aside></article><footer>© 2026</footer>`,
            ),
        ).toBe(`Title\n${paragraph}\nA note.`);
    });

    it.each([
        '<article><a href="/x">Another post title</a></article>',
        `<article><a href="/x">${paragraph}</a><p>Read more</p></article>`,
    ])("does not take a lone article without a paragraph: %j", (card) => {
        const text = `<div><p>${paragraph}</p><p>${paragraph}</p></div>`;

        expect(read(`<div>${text}${card}</div>`)).toContain(
            `${paragraph}\n${paragraph}`,
        );
        expect(extractMainHtml(card)).toBeUndefined();
    });

    it("takes a lone article whose text is in no paragraph element", () => {
        const article = `<article><div>${paragraph}</div></article>`;

        expect(extractMainHtml(`${article}<p>${paragraph}</p>`)).toBe(article);
    });

    const long = `<p>${"A short article sentence with a few words. ".repeat(3)}</p>`;
    const longMenu = `<nav>${Array.from({ length: 20 }, (_, index) => `<a href="/">Menu item number ${index}</a>`).join("")}</nav>`;
    const titled = `<main><h1>T</h1>${long}${long}</main>`;
    const sidebarMain = `<main class="with-sidebar">${long}${long}</main>`;
    const post = `<article class="post no-sidebar">${long}${long}</article>`;

    it.each([
        [sidebarMain, sidebarMain],
        [post, post],
        [`<div class="site-content no-sidebar">${titled}</div>`, titled],
        [`<div class="content-sidebar-wrap">${titled}</div>`, titled],
    ])("is not swayed by a menu longer than the page: %j", (page, content) => {
        expect(extractMainHtml(longMenu + page)).toBe(content);
    });

    it.each(['class="content-sidebar-wrap"', 'id="sidebar-layout"'])(
        "keeps the main part in a box with %s beside a large footer",
        (words) => {
            const main = `<main>${long}</main>`;
            const footer = `<div>${long.repeat(5)}</div>`;

            expect(
                extractMainHtml(`<div ${words}>${main}</div>${footer}`),
            ).toBe(main);
        },
    );

    it("keeps a main element with such a word beside more text", () => {
        const main = `<main class="sidebar-layout">${long}</main>`;

        expect(extractMainHtml(`${main}<div>${long.repeat(5)}</div>`)).toBe(
            main,
        );
    });

    it.each(["no-comments", "with-sidebar"])(
        "does not read a feature from class %j",
        (name) => {
            const main = `<main><div class="${name}"><p>${paragraph}</p></div><p>${paragraph}</p></main>`;

            expect(extractMainHtml(main)).toBe(main);
        },
    );

    it("finds the paragraphs of a page that marks nothing", () => {
        expect(
            read(
                `<body><div class="top">${menu}</div><div class="wrap"><div class="post"><h1>Title</h1><p>${paragraph}</p><p>${paragraph}</p></div><div class="side"><ul><li><a href="/a">${paragraph}</a></li></ul></div></div><div>© 2026</div></body>`,
            ),
        ).toBe(`Title\n${paragraph}\n${paragraph}`);
    });

    it("keeps the sections that belong together", () => {
        const section = (text: string, count: number): string =>
            `<section><h2>${text}</h2>${`<p>${paragraph}</p>`.repeat(count)}</section>`;
        const text = read(
            `<div>${section("One", 5)}${section("Two", 2)}<section><a href="/">Next</a></section></div>`,
        );

        expect(text).toContain("One");
        expect(text).toContain("Two");
        expect(text).not.toContain("Next");
    });

    it("reads text that is in no paragraph", () => {
        expect(
            read(
                `<div><div>${paragraph}<br><br>${paragraph}</div></div>${menu}`,
            ),
        ).toBe(`${paragraph}\n${paragraph}`);
    });

    it("leaves out what surrounds the text", () => {
        const parts = [
            '<div class="post-comments"><p>First!</p></div>',
            '<div id="relatedPosts"><p>Read this</p></div>',
            '<div role="complementary"><p>About me</p></div>',
            "<form><p>Sign up</p></form>",
            "<button>Copy</button>",
            "<script>run()</script>",
            '<p hidden>Secret</p><p aria-hidden="true">#</p>',
            "<!-- note -->",
        ];

        expect(
            extractMainHtml(
                `<main><p>${paragraph}</p>${parts.join("")}</main>`,
            ),
        ).toBe(`<main><p>${paragraph}</p></main>`);
    });

    it("keeps an element with such a name when it holds most of the text", () => {
        expect(
            read(
                `<form><div class="content with-sidebar"><p>${paragraph}</p></div></form>`,
            ),
        ).toBe(paragraph);
    });

    it.each([
        "",
        "Hello",
        menu,
        "<main></main>",
        '<div id="root"></div><script>run()</script>',
        `<ul><li><a href="/a">${paragraph}</a></li></ul>`,
    ])("gives undefined for %j", (html) => {
        expect(extractMainHtml(html)).toBeUndefined();
    });

    it.each([
        ["a list", `<ol>${`<li>${paragraph}</li>`.repeat(6)}</ol>`],
        ["a box", `<div class="note">${`<p>${paragraph}</p>`.repeat(6)}</div>`],
        ["a section", `<section>${`<p>${paragraph}</p>`.repeat(8)}</section>`],
        [
            "a table",
            `<table><tr><td>${`<p>${paragraph}</p>`.repeat(5)}</td></tr></table>`,
        ],
    ])("keeps the text around %s", (_name, box) => {
        const content = `<h1>Install</h1><p>Start ${paragraph}</p>${box}<p>End ${paragraph}</p>`;
        expect(
            read(`<body>${menu}<div id="content">${content}</div></body>`),
        ).toBe(stripHtml(content));
    });

    it("keeps highlighted code and the headings of the text", () => {
        const code =
            '<pre><code><span class="token comment"># run this first</span>\nnpm i</code></pre>';
        const heading = '<h2 id="related-work">Related work</h2>';
        const html = `<main><p>${paragraph}</p>${heading}${code}</main>`;
        expect(extractMainHtml(html)).toBe(html);
    });

    it("reads a page without a box around its text", () => {
        expect(
            read(`<title>T</title>${menu}<h1>Hi</h1><p>${paragraph}</p>`),
        ).toBe(`Hi\n${paragraph}`);
        expect(read(`<h1>Hi</h1><p>Short.</p>`)).toBeUndefined();
    });

    it.each(["pre", "code"])(
        "leaves out buttons, scripts and hidden elements inside %s",
        (name) => {
            const html = `<article><p>${paragraph}</p><${name}><button>Copy</button><span class="comment"># run</span><script>track()</script><span hidden>secret</span></${name}></article>`;
            expect(extractMainHtml(html)).toBe(
                `<article><p>${paragraph}</p><${name}><span class="comment"># run</span></${name}></article>`,
            );
        },
    );

    it.each([
        `<div><p>${paragraph}</p><pre class="mermaid"><svg><foreignObject><div><span>Start</span></div></foreignObject></svg></pre></div>`,
        "<pre><template><pre></",
        "<pre><svg><pre>< ",
    ])("scores a page with hidden elements inside pre: %j", (html) => {
        expect(() => extractMainHtml(html)).not.toThrow();
    });

    const sentence = (index: number): string =>
        `Paragraph ${index} of the article, long enough to count as real text.`;
    const links =
        '<div class="x9"><a href="/">Home</a> <a href="/about">About</a></div>';
    const around = `<div class="sidebar"><p>${paragraph}</p></div><div class="comments"><p>${paragraph}</p><p>${paragraph}</p></div>`;
    const wrap = (classes: readonly string[], html: string): string =>
        classes.reduceRight(
            (inner, name) => `<div class="${name}">${inner}</div>`,
            html,
        );

    it.each<[string, number, string[]]>([
        ["plain boxes", 1, ["row"]],
        ["two plain boxes", 1, ["block", "inner"]],
        ["three plain boxes", 1, ["a", "b", "c"]],
        ["WordPress groups", 2, ["wp-block-group", "inner-container"]],
        [
            "Elementor",
            1,
            [
                "elementor-section",
                "elementor-column",
                "elementor-widget-wrap",
                "elementor-element elementor-widget elementor-widget-text-editor",
                "elementor-widget-container",
            ],
        ],
        ["Webflow", 2, ["div-block", "w-richtext"]],
        ["Wix", 1, ["comp-x1", "font_8", "c3"]],
        [
            "Squarespace",
            2,
            [
                "row sqs-row",
                "col sqs-col-12",
                "sqs-block html-block sqs-block-html",
                "sqs-block-content",
            ],
        ],
        ["Medium", 2, ["ab cd", "ef gh"]],
        ["Substack", 3, ["available-content", "body markup"]],
        ["widgets", 2, ["section", "column", "widget"]],
    ])("keeps every block of an article in %s", (_name, size, classes) => {
        const blocks = [0, 1, 2, 3, 4, 5].map(
            (index) => `<p>${sentence(index)}</p>`,
        );
        let body = "";
        for (let index = 0; index < blocks.length; index += size) {
            body += wrap(classes, blocks.slice(index, index + size).join(""));
        }
        const expected = ["Title", ...[0, 1, 2, 3, 4, 5].map(sentence)];

        expect(
            read(
                `<header>${menu}</header>${links}<div class="page"><div class="content"><h1>Title</h1>${body}</div>${around}</div><footer>© 2026</footer>`,
            ),
        ).toBe(expected.join("\n"));
    });

    it("leaves out a menu beside blocks that have no box around them", () => {
        const body = [0, 1, 2, 3]
            .map((index) =>
                wrap(["row", "column"], `<p>${sentence(index)}</p>`),
            )
            .join("");

        expect(read(`<body>${links}${body}</body>`)).toBe(
            [0, 1, 2, 3].map(sentence).join("\n"),
        );
    });

    it("leaves a short box of text apart from the article out", () => {
        const article = `<div><div>${`<p>${paragraph}</p>`.repeat(6)}</div></div>`;
        const teaser = `<div><div><p>Teaser: ${paragraph}</p></div></div>`;

        expect(read(`<div>${article}${teaser}</div>`)).not.toContain("Teaser");
    });

    it("leaves out the widgets of a sidebar", () => {
        expect(
            read(
                `<main><p>${paragraph}</p><div class="widget-area"><p>Aside</p></div><div id="widgetArea"><p>Aside</p></div></main>`,
            ),
        ).toBe(paragraph);
    });

    it("leaves out blocks of links beside paragraphs that have no box", () => {
        const paragraph = "<p>This is a real paragraph of plenty of text.</p>";

        expect(
            extractMainHtml(
                `${paragraph}<div><a href="/">Home</a></div><ul><li><a href="/">Home</a></li></ul>`,
            ),
        ).toBe(paragraph);
    });
});
