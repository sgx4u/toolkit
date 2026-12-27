import { describe, expect, it } from "vitest";
import { stripHtml } from "./strip-html.js";

describe("stripHtml", () => {
    it.each([
        ["", ""],
        ["plain", "plain"],
        ["<h1>Hi</h1><p>Fish &amp; <b>chips</b></p>", "Hi\nFish & chips"],
        ["a<br>b<script>x()</script>", "a\nb"],
        ["<search>x</search>y<hgroup>z</hgroup>w", "x\ny\nz\nw"],
        ["<style>p{}</style><!--c--><title>t</title>x", "x"],
        ["<p>  a \n\t b  </p>\n\n<p> </p><p>c</p>", "a b\nc"],
        ["<table><tr><td>a</td><td>b</td></tr></table>", "a b"],
        ["<pre>one\n  two</pre>", "one\n  two"],
        [
            "<p>a</p><pre>\n\n  x  y\n\n\tz\n</pre><p>b</p>",
            "a\n  x  y\n\n\tz\nb",
        ],
        ["<pre>a<br>b<br/><br>c</pre>", "a\nb\n\nc"],
        ["<pre><div>a</div>\n<div>  b</div></pre>", "a\n  b"],
        ["<pre><span>  </span></pre>x", "x"],
        ["<pre>&nbsp;&nbsp;a</pre>", "  a"],
        ["a&nbsp;b&nbsp; c&nbsp;", "a b c"],
        ["<select><option>A<option>B</select>", "A\nB"],
        ["a <!-- --> b", "a b"],
        ["1 < 2 &lt;b&gt;", "1 < 2 <b>"],
    ])("returns the text of %j", (html, expected) => {
        expect(stripHtml(html)).toBe(expected);
    });

    it("takes a pre that starts with millions of line breaks", () => {
        expect(stripHtml(`<pre>${"\n".repeat(4_000_000)}a</pre>`)).toBe("a");
    });
});

/** The text with the addresses of the links. */
function stripWithLinks(html: string, baseUrl?: string): string {
    return stripHtml({
        html,
        includeLinks: true,
        ...(baseUrl === undefined ? {} : { baseUrl }),
    });
}

describe("stripHtml with includeLinks", () => {
    it.each([
        [
            '<a href="https://a.com/r">Reset password</a>',
            "Reset password (https://a.com/r)",
        ],
        [
            '<p>Please <a href="https://a.com/v">verify your email</a>.</p>',
            "Please verify your email (https://a.com/v).",
        ],
        ["<a href=/a> A </a><a href=/b>B</a>", "A (/a) B (/b)"],
        ['<a href="https://a.com">https://a.com</a>', "https://a.com"],
        ['<a href="mailto:x@a.com">x@a.com</a>', "x@a.com"],
        ['<a href="TEL:+15550100">+15550100</a>', "+15550100"],
        ['<a href="mailto:x@a.com">mailto:x@a.com</a>', "mailto:x@a.com"],
        ['<a href="mailto:x@a.com">Mail us</a>', "Mail us (mailto:x@a.com)"],
        [
            '<a href="#top">Top</a> <a href="">E</a> <a href=" ">S</a>',
            "Top E S",
        ],
        [
            '<a href="javascript:go()">J</a> <a href=" JavaScript:go()">K</a>',
            "J K",
        ],
        ['<a href="http://[bad">bad</a> <a name=x>no</a>', "bad no"],
        ['<a href=/h><img src=i alt="Home"></a>', "Home (/h)"],
        ["x<a href=/h><img src=i></a>y", "x /h y"],
        ['<a href=/1><img></a><a href=/2><img alt=""></a>', "/1 /2"],
        [
            '<a href="https://a.com"><img alt="https://a.com"></a>',
            "https://a.com",
        ],
        ['<a href="#x"><img alt="Logo"></a>z', "z"],
        [
            "<a href=/c><div><h2>Title</h2><p>More</p></div></a><p>end</p>",
            "Title\nMore (/c)\nend",
        ],
        ["<a href=/c><div><img alt=Card></div></a>", "Card (/c)"],
        ["<a href=/c><pre>a\n  b</pre></a>", "a\n  b (/c)"],
        [
            "<pre>see <a href=/d>docs</a>\n  <a href=/e><div>42</div></a></pre>",
            "see docs (/d)\n  \n42 (/e)",
        ],
        [
            "<table><tr><td><a href=/t>T</a></td><td>U</td></tr></table>",
            "T (/t) U",
        ],
        ["<ul><li><a href=/l>One</a></li></ul>", "One (/l)"],
        ['<a href=" https://a.com/a\nb ">n</a>', "n (https://a.com/ab)"],
        [
            "<map><area href=/m alt=M></map><script><a href=/s>s</a></script>x",
            "x",
        ],
    ])("returns the text of %j", (html, expected) => {
        expect(stripWithLinks(html)).toBe(expected);
    });

    it("resolves against baseUrl and base", () => {
        expect(stripWithLinks("<a href=r>R</a>", "https://a.com/d/p")).toBe(
            "R (https://a.com/d/r)",
        );
        expect(
            stripWithLinks(
                "<a href=r>R</a><base href=/b/>",
                "https://a.com/d/p",
            ),
        ).toBe("R (https://a.com/b/r)");
        expect(stripWithLinks("<base href=/b/><a href=r>R</a>")).toBe("R (r)");
    });

    it("writes an address once when the text is the written or resolved one", () => {
        const base = "https://a.com/";

        expect(
            stripWithLinks('<a href="https://a.com">https://a.com</a>', base),
        ).toBe("https://a.com");
        expect(stripWithLinks("<a href=/x>/x</a>", base)).toBe("/x");
    });

    it("keeps the bare call and includeLinks false unchanged", () => {
        const html = '<a href="https://a.com">Go</a>';

        expect(stripHtml(html)).toBe("Go");
        expect(stripHtml({ html })).toBe("Go");
        expect(stripHtml({ html, includeLinks: false, baseUrl: "x" })).toBe(
            "Go",
        );
    });

    it("makes a run of spaces in an address without a base one space", () => {
        expect(
            stripHtml({ html: '<a href="/a  b">t</a>', includeLinks: true }),
        ).toBe("t (/a b)");
    });
});
