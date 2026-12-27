import { describe, expect, it } from "vitest";
import { parseHtml } from "../parse-html/parse-html.js";
import type { HtmlNodeType } from "../parse-html/parse-html.type.js";
import { sanitizeHtml } from "./sanitize-html.js";

/** Script vectors, several from the OWASP and DOMPurify collections. */
const attacks: [string, string][] = [
    ["<script>alert(1)</script>ok", "ok"],
    ["<SCRIPT>alert(1)</SCRIPT>ok", "ok"],
    ['<script src="//evil.test/x.js"></script>', ""],
    ["<script>alert(1)<p>x</p>", ""],
    ["<script/>alert(1)</script>", ""],
    ["<script\n>alert(1)</script\n>", ""],
    ['<SCRIPT/XSS SRC="http://xss.test/xss.js"></SCRIPT>', ""],
    ["<scr<script>ipt>alert(1)</scr</script>ipt>", "ipt&gt;alert(1)ipt&gt;"],
    ["<style>*{x:expression(alert(1))}</style>ok", "ok"],
    ["<svg onload=alert(1)><b>x</b></svg>", ""],
    ["<svg/onload=alert('XSS')>", ""],
    ["<svg/><b>x</b>", "<b>x</b>"],
    ['<math><mtext><a href="javascript:alert(1)">x</a></mtext></math>', ""],
    ['<iframe srcdoc="<script>alert(1)</script>"></iframe>ok', "ok"],
    ['<object data="javascript:alert(1)"></object>', ""],
    ['<embed src="javascript:alert(1)">', ""],
    ["<template><img src=x onerror=alert(1)></template>", ""],
    ["<textarea><img src=x onerror=alert(1)></textarea>", ""],
    ["<title><img src=x onerror=alert(1)></title>", ""],
    ["<xmp><img src=x onerror=alert(1)></xmp>", ""],
    ["<plaintext><b>x</b>", ""],
    [
        '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
        '<img src="x">&quot;&gt;',
    ],
    ['<form action="javascript:alert(1)"><b>x</b></form>', "<b>x</b>"],
    ["<input autofocus onfocus=alert(1)>", ""],
    ['<meta http-equiv="refresh" content="0;url=javascript:alert(1)">', ""],
    ['<base href="javascript:alert(1)//">', ""],
    ['<link rel="import" href="//evil.test">', ""],
    ["<img src=x onerror=alert(1)>", '<img src="x">'],
    ['<img src="x"onerror="alert(1)">', '<img src="x">'],
    ['<img/src="x"/onerror=alert(1)>', '<img src="x">'],
    ["<b ONCLICK=alert(1)>x</b>", "<b>x</b>"],
    ["<b/onclick=alert(1)>x</b>", "<b>x</b>"],
    ["<body onload=alert(1)>x", "x"],
    ["<details open ontoggle=alert(1)>x</details>", "x"],
    ["<video><source onerror=alert(1)></video>", ""],
    ['<p style="background:url(javascript:alert(1))">x</p>', "<p>x</p>"],
    ['<a href="javascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="JaVaScRiPt:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="   javascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="\u0001 javascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="jav\tascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="jav&#x0A;ascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="jaVa&#x0d;&#x0a;Script:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="&#14;javascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="&#106;avascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="&#x6A&#x61vascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="&#0000106&#0000097vascript:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="javascript&colon;alert(1)">x</a>', "<a>x</a>"],
    ['<a href="JAVASCRIPT&Tab;:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="java&NewLine;script:alert(1)">x</a>', "<a>x</a>"],
    ['<a href="vbscript:msgbox(1)">x</a>', "<a>x</a>"],
    ['<a href="data:text/html,<script>alert(1)</script>">x</a>', "<a>x</a>"],
    ['<a href="file:///etc/passwd">x</a>', "<a>x</a>"],
    ['<a xlink:href="javascript:alert(1)">x</a>', "<a>x</a>"],
    ['<img src="data:image/svg+xml,<svg onload=alert(1)>">', "<img>"],
    [
        '<blockquote cite="javascript:alert(1)">x</blockquote>',
        "<blockquote>x</blockquote>",
    ],
    ["<!--<script>alert(1)</script>-->ok", "ok"],
    ["<!--x--!><img src=x onerror=alert(1)>", '<img src="x">'],
    ["<!--[if IE]><script>alert(1)</script><![endif]-->", ""],
    ["<![CDATA[<script>alert(1)</script>]]>", "alert(1)]]&gt;"],
    ["<!DOCTYPE html><?x y?><b>x</b>", "<b>x</b>"],
    [
        "&lt;script&gt;alert(1)&lt;/script&gt;",
        "&lt;script&gt;alert(1)&lt;/script&gt;",
    ],
    ["<p>a</p onclick=alert(1)><b>b</b>", "<p>a</p><b>b</b>"],
    ['<IMG """><SCRIPT>alert("XSS")</SCRIPT>">', "<img>&quot;&gt;"],
    ['<<SCRIPT>alert("XSS");//<</SCRIPT>', "&lt;"],
    ['<IMG SRC="javascript:alert(1)"', ""],
    [
        "<form><math><mtext></form><form><mglyph><style></math><img src onerror=alert(1)>",
        "",
    ],
];

/** Attribute values that could break out of their quotes. */
const quoting: [string, string][] = [
    [
        '<a title="x&quot; onclick=&quot;alert(1)">y</a>',
        '<a title="x&quot; onclick=&quot;alert(1)">y</a>',
    ],
    [
        "<a title='\"><script>alert(1)</script>'>y</a>",
        '<a title="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;">y</a>',
    ],
    ["<p title=`a`>x</p>", '<p title="`a`">x</p>'],
    [
        '<a href="https://a.test/" href="javascript:alert(1)">x</a>',
        '<a href="https://a.test/">x</a>',
    ],
];

/** Whether a tree holds anything that could run. */
function canRun(nodes: HtmlNodeType[]): boolean {
    return nodes.some((node) => {
        if (node.type !== "element") return node.type === "comment";
        if (/^(script|style|iframe|svg|math|object|embed)$/.test(node.name)) {
            return true;
        }
        const isUnsafe = Object.entries(node.attributes).some(
            ([name, value]) =>
                name.startsWith("on") ||
                name === "style" ||
                /^\s*(javascript|vbscript|data):/i.test(value),
        );

        return isUnsafe || canRun(node.children);
    });
}

describe("sanitizeHtml", () => {
    it("keeps a telephone link", () => {
        expect(sanitizeHtml('<a href="tel:+123">c</a>')).toBe(
            '<a href="tel:+123">c</a>',
        );
    });

    it.each([...attacks, ...quoting])("cleans %j", (html, expected) => {
        const output = sanitizeHtml(html);

        expect(output).toBe(expected);
        expect(sanitizeHtml(output)).toBe(output);
        expect(canRun(parseHtml(output))).toBe(false);
    });

    it.each([
        "<p><button><div>x</div></button></p>",
        "<ul><li><x-y><li>a</li></x-y></li></ul>",
        "<a href=/1><object><a href=/2>x</a></object></a>",
        "<table><a><tr><td><a>x",
        "<p><span><p>x",
        "<pre>\n\n\nx</pre>",
        "<pre><font>\nx</font></pre>",
        "<p>a&#13;b</p>",
        `${"<div>".repeat(600)}x`,
        `<listing><img src=x onerror=alert(1)></listing>`,
    ])("gives the same output twice for %j", (html) => {
        const output = sanitizeHtml(html);

        expect(sanitizeHtml(output)).toBe(output);
        expect(canRun(parseHtml(output))).toBe(false);
    });

    it("keeps the default elements and relative addresses", () => {
        const html =
            '<h1 class="c" id="i">T</h1><ol start="3"><li><a href="//a.test/b:c">x</a></li></ol><img src="/a.png" alt="A" width="1">';

        expect(sanitizeHtml(html)).toBe(
            '<h1>T</h1><ol start="3"><li><a href="//a.test/b:c">x</a></li></ol><img src="/a.png" alt="A" width="1">',
        );
    });

    it("takes its own tags and attributes, and freezes nothing", () => {
        const allowedAttributes = Object.freeze({
            "*": Object.freeze(["CLASS"]),
        });
        const allowedTags = Object.freeze(["P"]);
        const options = Object.freeze({
            html: '<p class="a" title="b"><b>x</b></p>',
            allowedTags,
            allowedAttributes,
        });

        expect(sanitizeHtml(options)).toBe('<p class="a">x</p>');
    });

    it("never keeps a forbidden tag, attribute or scheme", () => {
        const output = sanitizeHtml({
            html: '<script>a</script><style>b</style><svg></svg><a href="javascript:x" onclick="y" style="z" srcdoc="s">c</a><a href="vbscript:x">d</a>',
            allowedTags: ["script", "style", "svg", "a"],
            allowedAttributes: {
                a: ["href", "onclick", "style", "srcdoc"],
            },
            allowedSchemes: ["javascript", "vbscript"],
        });

        expect(output).toBe("<a>c</a><a>d</a>");
    });

    it.each([
        ["a.png 1x, https://a.test/b.png 2x", true],
        ["a.png 1x,javascript:x 2x", false],
        ["a.png,, data:x", false],
    ])("checks every address of the srcset %j", (srcset, isKept) => {
        const output = sanitizeHtml({
            html: `<img srcset="${srcset}">`,
            allowedTags: ["img"],
            allowedAttributes: { img: ["srcset"] },
        });

        expect(output).toBe(isKept ? `<img srcset="${srcset}">` : "<img>");
    });

    it("checks every address of ping", () => {
        const output = sanitizeHtml({
            html: '<a ping="https://a.test javascript:x">x</a>',
            allowedAttributes: { a: ["ping"] },
        });

        expect(output).toBe("<a>x</a>");
    });

    it("changes nothing again when nested heads are allowed", () => {
        const options = { allowedTags: ["head", "pre", "td"] };
        const once = sanitizeHtml({
            ...options,
            html: "<head><head><head><pre></pre><td>",
        });

        expect(sanitizeHtml({ ...options, html: once })).toBe(once);
    });

    it("adds rel next to target and keeps the tokens of an allowed rel", () => {
        const html = '<a target="_blank" rel="nofollow noopener">x</a>';

        expect(
            sanitizeHtml({
                html,
                allowedAttributes: { a: ["target", "rel"] },
            }),
        ).toBe('<a target="_blank" rel="nofollow noopener noreferrer">x</a>');
        expect(
            sanitizeHtml({ html, allowedAttributes: { a: ["target"] } }),
        ).toBe('<a target="_blank" rel="noopener noreferrer">x</a>');
    });

    it("keeps a textarea as text when it is listed", () => {
        const output = sanitizeHtml({
            html: "<textarea></p><script>x</script></textarea>",
            allowedTags: ["textarea"],
        });

        expect(output).toBe(
            "<textarea>&lt;/p&gt;&lt;script&gt;x&lt;/script&gt;</textarea>",
        );
    });

    it("works with the documented calls", () => {
        expect(
            sanitizeHtml('<p onclick="x()">Hi<script>alert(1)</script></p>'),
        ).toBe("<p>Hi</p>");
        expect(
            sanitizeHtml('<a href="javascript:alert(1)" title="t">x</a>'),
        ).toBe('<a title="t">x</a>');
        expect(
            sanitizeHtml({ html: "<p>a <b>b</b></p>", allowedTags: ["b"] }),
        ).toBe("a <b>b</b>");
    });

    it("matches the element keys of the attributes in any case", () => {
        const html = '<a href="/x" title="t">x</a>';

        expect(
            sanitizeHtml({
                html,
                allowedAttributes: { A: ["HREF"], a: ["title"] },
            }),
        ).toBe(html);
    });

    it("splits a srcset where a browser does", () => {
        const html =
            '<img srcset="https://a.com/w=1,q:80/a.jpg 2x, https://a.com/b.jpg 3x">';
        const allowedAttributes = { img: ["srcset"] };

        expect(sanitizeHtml({ html, allowedAttributes })).toBe(html);
        expect(
            sanitizeHtml({
                html: '<img srcset="a.jpg 1x,javascript:x 2x">',
                allowedAttributes,
            }),
        ).toBe("<img>");
    });

    it("sanitizes what follows an element past the depth limit", () => {
        const html = `${"<div>".repeat(500)}<select><option>x</option></select><script>y</script>`;

        expect(sanitizeHtml(html)).toBe(
            `${"<div>".repeat(500)}x${"</div>".repeat(500)}`,
        );
    });

    it("gives the same output again for a carriage return", () => {
        const output = sanitizeHtml({ html: "<p>a&#13;b</p>" });

        expect(output).toBe("<p>a&#13;b</p>");
        expect(sanitizeHtml({ html: output })).toBe(output);
    });
});
