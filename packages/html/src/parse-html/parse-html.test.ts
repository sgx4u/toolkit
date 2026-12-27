import { describe, expect, it } from "vitest";
import { stringifyHtml } from "../stringify-html/stringify-html.js";
import { parseHtml } from "./parse-html.js";

describe("parseHtml in SVG and MathML", () => {
    it("reads a self-closing element as empty only there", () => {
        expect(parseHtml("<svg><path/><g/></svg>")).toMatchObject([
            { name: "svg", children: [{ name: "path" }, { name: "g" }] },
        ]);
        expect(parseHtml("<div/>a")).toMatchObject([
            { name: "div", children: [{ text: "a" }] },
        ]);
    });
});
import type { HtmlNodeType } from "./parse-html.type.js";

/** A short form of a tree: `name(children)`, `'text'`, `!comment`. */
function outline(nodes: HtmlNodeType[]): string {
    return nodes
        .map((node) => {
            if (node.type === "text") return `'${node.text}'`;
            if (node.type === "comment") return `!${node.text}`;

            return `${node.name}(${outline(node.children)})`;
        })
        .join(" ");
}

describe("parseHtml", () => {
    it("returns elements, attributes and text", () => {
        expect(parseHtml('<a href="/x">Hi</a>')).toEqual([
            {
                type: "element",
                name: "a",
                attributes: { href: "/x" },
                children: [{ type: "text", text: "Hi" }],
            },
        ]);
        expect(parseHtml("<p>a<p>b")).toHaveLength(2);
    });

    it.each([
        ["", ""],
        ["plain < text", "'plain < text'"],
        ["<BR/>a<img>b", "br() 'a' img() 'b'"],
        ["a</br>b</BR x=1>", "'a' br() 'b' br()"],
        ["<ul><li>a<li>b</ul>", "ul(li('a') li('b'))"],
        ["<ul><li><ul><li>a</ul></li></ul>", "ul(li(ul(li('a'))))"],
        [
            "<table><tr><td>a<td>b<tr><th>c</table>",
            "table(tr(td('a') td('b')) tr(th('c')))",
        ],
        [
            "<table><thead><tr><td>a<tbody><tr><td>b</table>",
            "table(thead(tr(td('a'))) tbody(tr(td('b'))))",
        ],
        ["<dl><dt>a<dd>b</dl>", "dl(dt('a') dd('b'))"],
        [
            "<ul><li>a<table><tr><td><li>b</li></td></tr></table></li></ul>",
            "ul(li('a' table(tr(td(li('b'))))))",
        ],
        [
            "<dl><dd>a<table><tr><td><dt>b</dt></td></tr></table></dd></dl>",
            "dl(dd('a' table(tr(td(dt('b'))))))",
        ],
        ["<head><head><p>a", "head(head()) p('a')"],
        [
            "<select><option>a<option>b</select>",
            "select(option('a') option('b'))",
        ],
        ["<p>a<div>b</div></p>", "p('a') div('b')"],
        ["<a>x<a>y</a></a>", "a('x') a('y')"],
        ["<b><i>a</b>c", "b(i('a')) 'c'"],
        ["a</p></x>b", "'ab'"],
        ["a </", "'a </'"],
        ["a<!--c-->b<!-->d", "'a' !c 'b' ! 'd'"],
        ["<!DOCTYPE html><?xml?>a</>b</ c>", "!?xml? 'ab' ! c"],
        ["<!-- open", "! open"],
        ["<!x", "!x"],
        ["<script>if (a<b) x</p></SCRIPT>y", "script('if (a<b) x</p>') 'y'"],
        ["<style></style>a", "style() 'a'"],
        ["<title>a &amp; b", "title('a & b')"],
        ["<textarea>\n<b></textarea>", "textarea('<b>')"],
        ["<plaintext></plaintext>", "plaintext('</plaintext>')"],
        ["<pre>\na</pre>", "pre('a')"],
        ["<svg/>a", "svg() 'a'"],
        [
            "<table><caption>c<tr><td>a</table>",
            "table(caption('c') tr(td('a')))",
        ],
        [
            "<table><caption>c<colgroup><col><thead><tr><td>a</table>",
            "table(caption('c') colgroup(col()) thead(tr(td('a'))))",
        ],
        ["<table><caption>c<col></table>", "table(caption('c') col())"],
        ["<table><colgroup><tbody></table>", "table(colgroup() tbody())"],
        ["<table><colgroup><td>a</table>", "table(colgroup() td('a'))"],
        [
            "<table><caption><table><tr></table></caption></table>",
            "table(caption(table(tr())))",
        ],
        [
            "<head><title>t</title><meta><body>a",
            "head(title('t') meta()) body('a')",
        ],
        [
            "<head><template><p>a</template><p>b",
            "head(template(p('a'))) p('b')",
        ],
        [
            "<select><optgroup><option>a<optgroup><option>b</select>",
            "select(optgroup(option('a')) optgroup(option('b')))",
        ],
        ["<ruby>a<rp>(<rt>b<rp>)</ruby>", "ruby('a' rp('(') rt('b') rp(')'))"],
        [
            "<p>a<hgroup></hgroup><p>b<search>",
            "p('a') hgroup() p('b') search()",
        ],
        ["<h2>A</h3><p>b</p>", "h2('A') p('b')"],
        ["a<b", "'a'"],
        ['a<b x="', "'a'"],
        ["a\r\nb\u0000", "'a\nb\uFFFD'"],
    ])("parses %j", (html, expected) => {
        expect(outline(parseHtml(html))).toBe(expected);
    });

    it("reads every attribute form and keeps the first of two", () => {
        const [node] = parseHtml(
            "<a ID=1 b='2 >' c d=\"&lt;\" id=3 e = f/ __proto__=p>",
        );

        expect(node).toHaveProperty("attributes", {
            id: "1",
            b: "2 >",
            c: "",
            d: "<",
            e: "f/",
            ["__proto__"]: "p",
        });
    });

    it("keeps an ampersand that only looks like a reference", () => {
        const [node] = parseHtml('<a href="/?a=1&copy=2&amp;b=3&copy;">');

        expect(node).toHaveProperty("attributes.href", "/?a=1&copy=2&b=3©");
    });

    it("adds elements past 500 levels without content", () => {
        const html = `${"<div>".repeat(600)}x${"</div>".repeat(600)}y`;
        const nodes = parseHtml(html);
        let depth = 0;
        let node = nodes[0];
        while (node?.type === "element") {
            depth += 1;
            node = node.children[0];
        }

        expect(depth).toBe(501);
        expect(nodes.at(-1)).toEqual({ type: "text", text: "y" });
    });

    it.each([
        ["/s?x=1&region", "/s?x=1&region"],
        ["/s?a&copy2", "/s?a&copy2"],
        ["AT&ampersand", "AT&ampersand"],
        ["&regions;", "&regions;"],
        ["&copy=1", "&copy=1"],
        ["&reg_id", "\u00ae_id"],
        ["a&amp;b&copy", "a&b\u00a9"],
    ])("reads %j in an attribute as a browser does", (value, expected) => {
        expect(parseHtml(`<a href="${value}"></a>`)).toMatchObject([
            { attributes: { href: expected } },
        ]);
    });

    it("does not end a heading at the start of another", () => {
        expect(parseHtml("<h1>a<h2>b")).toHaveLength(1);
    });

    it("ignores an end tag in a table that names an element around it", () => {
        const html =
            "<div><table><tr><td>a</div></td><td>b</td></tr></table></div>";

        expect(stringifyHtml(parseHtml(html))).toBe(
            "<div><table><tr><td>a</td><td>b</td></tr></table></div>",
        );
        expect(stringifyHtml(parseHtml("<template><table></template>x"))).toBe(
            "<template><table></table></template>x",
        );
    });
});
