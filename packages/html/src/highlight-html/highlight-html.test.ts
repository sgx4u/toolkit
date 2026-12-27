import { describe, expect, it } from "vitest";
import { highlightHtml } from "./highlight-html.js";

describe("highlightHtml", () => {
    it.each([
        ["", "a", ""],
        ["<p>Red fox</p>", "", "<p>Red fox</p>"],
        ["<p>Red fox</p>", "dog", "<p>Red fox</p>"],
        ["Red FOX", "fox", "Red <mark>FOX</mark>"],
        [
            '<a href="/fox" title="fox">fox</a>',
            "fox",
            '<a href="/fox" title="fox"><mark>fox</mark></a>',
        ],
        [
            "<p>fo<b>o</b></p>",
            "foo",
            "<p><mark>fo</mark><b><mark>o</mark></b></p>",
        ],
        [
            "<p>Ünï caf&eacute;</p>",
            "CAFÉ",
            "<p>Ünï <mark>caf&eacute;</mark></p>",
        ],
        ["a &lt;b&gt; c", "<b>", "a <mark>&lt;b&gt;</mark> c"],
        ["AT&T &amp; co", "t & c", "AT&<mark>T &amp; c</mark>o"],
        [
            "<p>red\r\n   fox</p>",
            "red fox",
            "<p><mark>red\r\n   fox</mark></p>",
        ],
        ["red&nbsp;fox", "red fox", "<mark>red&nbsp;fox</mark>"],
        [
            "<b>red </b> <i>fox</i>",
            "red fox",
            "<b><mark>red </mark></b> <i><mark>fox</mark></i>",
        ],
        ["a<p>b</p>", "ab", "a<p>b</p>"],
        ["a<br>b", "ab", "a<br>b"],
        [
            "<table><tr><td>a<td>b</table>",
            "ab",
            "<table><tr><td>a<td>b</table>",
        ],
        ["a<img src=x>b", "ab", "a<img src=x>b"],
        ["<ul> <li>a</li> </ul>", " ", "<ul> <li>a</li> </ul>"],
        ["a<!-- c -->b", "ab", "<mark>a</mark><!-- c --><mark>b</mark>"],
        ["<pre>a  b\nc</pre>", "a  b", "<pre><mark>a  b</mark>\nc</pre>"],
        [
            "<title>a</title><style>a</style><script>a</script><svg><text>a</text></svg><textarea>a</textarea><select><option>a</select>",
            "a",
            "<title>a</title><style>a</style><script>a</script><svg><text>a</text></svg><textarea>a</textarea><select><option>a</select>",
        ],
        ["cafe\u0301", "cafe", "cafe\u0301"],
        ["👨‍👩‍👧", "👩", "👨‍👩‍👧"],
        ["&fjlig;", "f", "<mark>&fjlig;</mark>"],
        ["a</x>b", "ab", "<mark>a</mark></x><mark>b</mark>"],
        ["a\rb\0", "b\uFFFD", "a\r<mark>b\0</mark>"],
        [
            "<!doctype html>\r\n<p>a",
            "a",
            "<!doctype html>\r\n<p><mark>a</mark>",
        ],
    ])("marks %j for %j", (html, query, expected) => {
        expect(highlightHtml({ html, query })).toBe(expected);
    });

    it("takes a list, the longest first", () => {
        expect(
            highlightHtml({ html: "cat catalog", query: ["cat", "catalog"] }),
        ).toBe("<mark>cat</mark> <mark>catalog</mark>");
    });

    it("takes the case, tag and class", () => {
        expect(
            highlightHtml({ html: "A a", query: "a", ignoreCase: false }),
        ).toBe("A <mark>a</mark>");
        expect(
            highlightHtml({
                html: "a",
                query: "a",
                tag: "em",
                className: 'x"y',
            }),
        ).toBe('<em class="x&quot;y">a</em>');
    });
});
