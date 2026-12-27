import { describe, expect, it } from "vitest";
import { parseHtml } from "../parse-html/parse-html.js";
import type { HtmlNodeType } from "../parse-html/parse-html.type.js";
import { stringifyHtml } from "./stringify-html.js";

function element(
    name: string,
    attributes: Record<string, string> = {},
    children: HtmlNodeType[] = [],
): HtmlNodeType {
    return { type: "element", name, attributes, children };
}

describe("stringifyHtml", () => {
    it.each([
        "",
        "plain &amp; &lt;b&gt;",
        '<p class="a">Fish &amp; <b>chips</b><br><img src="a.png" alt="&quot;x&quot;"></p>',
        '<script>if (a < b && c > "d") {}</script><style>a>b{}</style>',
        "<textarea>&lt;/textarea&gt;</textarea><title>a &amp; b</title>",
        "<!-- note --><ul><li>a</li><li>b</li></ul>",
    ])("writes %j back", (html) => {
        expect(stringifyHtml(parseHtml(html))).toBe(html);
    });

    it.each([
        "<pre>\n\na</pre>",
        "<textarea>\n\na</textarea>",
        "<svg><path d='M0'/><path/></svg><p/>x",
        "<?x ?><!x --><!-->a<!---->",
        "<p>a<p>b<table><tr><td>c",
        "<div>".repeat(600),
        "<plaintext></plaintext><b>",
        '<a <b =c d="1" d="2">x</a>',
        "</br><br></br>",
    ])("writes a tree that parses the same for %j", (html) => {
        const tree = parseHtml(html);

        expect(parseHtml(stringifyHtml(tree))).toEqual(tree);
    });

    it("keeps self-closing SVG elements apart", () => {
        expect(stringifyHtml(parseHtml("<svg><path/><path/></svg>"))).toBe(
            "<svg><path></path><path></path></svg>",
        );
    });

    it("cannot be broken out of by a changed tree", () => {
        expect(
            stringifyHtml([
                element("script", {}, [
                    { type: "text", text: 'x="</SCRIPT><img>"' },
                ]),
                { type: "comment", text: "a--><img>--!>" },
                { type: "comment", text: "><img>" },
                element("a", { 'x" y>': "1", "": "2", title: '"><img>' }),
                element("img src=x onerror=y", {}, [
                    { type: "text", text: "<i>" },
                ]),
            ]),
        ).toBe(
            '<script>x="<\\/SCRIPT><img>"</script><!--a-- ><img>-- !>--><!-- ><img>--><a title="&quot;&gt;&lt;img&gt;"></a>&lt;i&gt;',
        );
    });

    it("writes no content for a void element", () => {
        expect(
            stringifyHtml([element("br", {}, [{ type: "text", text: "x" }])]),
        ).toBe("<br>");
    });

    it("writes a carriage return so it is read back as one", () => {
        const html = '<p title="a&#13;b">c&#13;d</p>';

        expect(stringifyHtml(parseHtml(html))).toBe(html);
    });
});
