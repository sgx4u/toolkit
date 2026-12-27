import { describe, expect, it } from "vitest";
import { linkifyHtml } from "./linkify-html.js";

function link(address: string, text = address): string {
    return `<a href="${address}">${text}</a>`;
}

describe("linkifyHtml", () => {
    it.each([
        ["", ""],
        ["<p>no address</p>", "<p>no address</p>"],
        [
            "<p>go to https://a.com.</p>",
            `<p>go to ${link("https://a.com")}.</p>`,
        ],
        ["www.a.com", link("https://www.a.com", "www.a.com")],
        ["ada@a.com", link("mailto:ada@a.com", "ada@a.com")],
        ["https://a.com/?x=1&amp;y=2", link("https://a.com/?x=1&amp;y=2")],
        ["&lt;https://a.com&gt;", `&lt;${link("https://a.com")}&gt;`],
        ["<b>https://a.com</b>.", `<b>${link("https://a.com")}</b>.`],
        [
            "https://a.com<br>https://b.com",
            `${link("https://a.com")}<br>${link("https://b.com")}`,
        ],
        [
            "<p>詳しくはhttps://a.comをご覧ください</p>",
            `<p>詳しくは${link("https://a.com")}をご覧ください</p>`,
        ],
        [
            "<!doctype html>\r\n<p>https://a.com\r\n",
            `<!doctype html>\r\n<p>${link("https://a.com")}\r\n`,
        ],
        [
            'https://a.com/guide<sup><a href="#n1">1</a></sup>',
            `${link("https://a.com/guide")}<sup><a href="#n1">1</a></sup>`,
        ],
        [
            "www.a.com<sup>2</sup>.",
            `${link("https://www.a.com", "www.a.com")}<sup>2</sup>.`,
        ],
        [
            "<sup>1</sup>www.a.com",
            `<sup>1</sup>${link("https://www.a.com", "www.a.com")}`,
        ],
        [
            'ada@a.com<a href="#n1">1</a>',
            `${link("mailto:ada@a.com", "ada@a.com")}<a href="#n1">1</a>`,
        ],
        ["<sup>https://a.com</sup>", `<sup>${link("https://a.com")}</sup>`],
    ])("links %j", (html, expected) => {
        expect(linkifyHtml(html)).toBe(expected);
    });

    it.each([
        '<a href="/x">https://a.com</a>',
        '<a href="/x"><b>https://a.com</b></a>',
        "<button>https://a.com</button>",
        "<code>https://a.com</code>",
        "<pre>https://a.com</pre>",
        "<script>https://a.com</script>",
        "<style>https://a.com</style>",
        "<textarea>https://a.com</textarea>",
        "<title>https://a.com</title>",
        "<svg><text>https://a.com</text></svg>",
        '<img alt="https://a.com" src="https://a.com/x.png">',
        "<!-- https://a.com -->",
        "https://a.com/<wbr>page",
        "https://a.com/pa<b>ge</b>",
        "<b>https://exam</b>ple.com",
        "https://a.com/<!-- -->page",
        "ada@<b>a.com</b>",
    ])("leaves %j", (html) => {
        expect(linkifyHtml(html)).toBe(html);
    });

    it("adds target and rel to new links only", () => {
        expect(
            linkifyHtml({
                html: '<a href="/x">x</a> https://a.com',
                target: "_blank",
                rel: "nofollow",
            }),
        ).toBe(
            '<a href="/x">x</a> <a href="https://a.com" target="_blank" rel="nofollow noopener noreferrer">https://a.com</a>',
        );
    });

    it("ends an address at an embedded object", () => {
        expect(linkifyHtml("www.a.com<embed src=a>x")).toBe(
            '<a href="https://www.a.com">www.a.com</a><embed src=a>x',
        );
    });
});
