import { describe, expect, it } from "vitest";
import { truncateHtml } from "./truncate-html.js";

describe("truncateHtml", () => {
    it.each<[string, number, string]>([
        ["", 5, ""],
        ["hello", 5, "hello"],
        ["hello!", 5, "hell…"],
        ["<p>Fish <b>and chips</b></p>", 9, "<p>Fish <b>and…</b></p>"],
        ["<p>Fish <b>and chips</b></p>", 6, "<p>Fish…</p>"],
        ["<b>a &amp; b", 5, "<b>a &amp; b</b>"],
        ["&lt;&lt;&lt;&lt;", 3, "&lt;&lt;…"],
        ["<p>abc</p>\n  <p>def</p>", 6, "<p>abc</p>\n  <p>def</p>"],
        ["<p>abc</p>\n  <p>def</p>", 5, "<p>abc</p>\n  <p>d…</p>"],
        ["<p>abc</p><p>def</p>", 4, "<p>abc…</p>"],
        ["  a  \n  b  ", 3, "  a  \n  b  "],
        [
            "<ul><li><a href='/x'>one</a></li><li>two</li></ul><p>t</p>",
            3,
            '<ul><li><a href="/x">on…</a></li></ul>',
        ],
        ["<img src=x><p>abcd</p><img src=y>", 3, '<img src="x"><p>ab…</p>'],
        [
            "<style>p{}</style><!--long comment-->ab",
            2,
            "<style>p{}</style><!--long comment-->ab",
        ],
        ["<pre>a  b</pre>", 3, "<pre>a …</pre>"],
        ["👨‍👩‍👧👨‍👩‍👧👨‍👩‍👧", 2, "👨‍👩‍👧…"],
        ["e\u0301e\u0301e\u0301", 2, "e\u0301…"],
        ["<img src=x>abc", 1, "…"],
        ["abc", 0, ""],
        ["<img src=x>", 0, '<img src="x">'],
        ["abc", -1, ""],
        ["abc", Number.NaN, ""],
        ["<i>abc", Number.POSITIVE_INFINITY, "<i>abc</i>"],
        ["abc", 2.9, "a…"],
    ])("shortens %j to %d", (html, maximumLength, expected) => {
        expect(truncateHtml({ html, maximumLength })).toBe(expected);
    });

    it("escapes and counts its ellipsis", () => {
        expect(
            truncateHtml({
                html: "abcdefgh",
                maximumLength: 6,
                ellipsis: " <>",
            }),
        ).toBe("abc &lt;&gt;");
        expect(
            truncateHtml({
                html: "abcdefgh",
                maximumLength: 2,
                ellipsis: "<<<",
            }),
        ).toBe("&lt;&lt;");
        expect(
            truncateHtml({ html: "abcd", maximumLength: 3, ellipsis: "" }),
        ).toBe("abc");
    });

    it.each([
        ["<xmp>abcdef", "<xmp>abc<</xmp>"],
        ["<plaintext>abcdef", "<plaintext>abc<"],
    ])("does not escape its ellipsis in %s", (html, expected) => {
        expect(truncateHtml({ html, maximumLength: 4, ellipsis: "<" })).toBe(
            expected,
        );
    });
});
