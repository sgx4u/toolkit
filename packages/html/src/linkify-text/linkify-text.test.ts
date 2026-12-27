import { describe, expect, it } from "vitest";
import { parseHtml } from "../parse-html/parse-html.js";
import type { HtmlNodeType } from "../parse-html/parse-html.type.js";
import { sanitizeHtml } from "../sanitize-html/sanitize-html.js";
import { linkifyText } from "./linkify-text.js";

function link(address: string, text = address): string {
    return `<a href="${address}">${text}</a>`;
}

describe("linkifyText", () => {
    it.each([
        ["", ""],
        ["a < b & \"c\" 'd'", "a &lt; b &amp; &quot;c&quot; &#39;d&#39;"],
        ["go to https://a.com/x.", `go to ${link("https://a.com/x")}.`],
        ["(http://a.com/x_(y)), ok?", `(${link("http://a.com/x_(y)")}), ok?`],
        ["[[https://a.com]]", `[[${link("https://a.com")}]]`],
        [
            "https://a.com,https://b.com",
            `${link("https://a.com")},${link("https://b.com")}`,
        ],
        [
            'https://a.com/"onmouseover="alert(1)',
            `${link("https://a.com/")}&quot;onmouseover=&quot;alert(1)`,
        ],
        [
            "https://a.com/'><img>",
            `${link("https://a.com/")}&#39;&gt;&lt;img&gt;`,
        ],
        [
            "javascript:alert(1) data:text/html,x",
            "javascript:alert(1) data:text/html,x",
        ],
        ["javascript://a.com/%0aalert(1)", "javascript://a.com/%0aalert(1)"],
        ["javascript:https://a.com", `javascript:${link("https://a.com")}`],
        [
            "www.example.com and ftp://a.com",
            `${link("https://www.example.com", "www.example.com")} and ftp://a.com`,
        ],
        ["ftp://ada@a.com", "ftp://ada@a.com"],
        ["https://bücher.example/ü", link("https://bücher.example/ü")],
        ["ada@bücher.example", "ada@bücher.example"],
        ["ada@web.gr\u00fcn.de", "ada@web.gr\u00fcn.de"],
        ["ada@web.gru\u0308n.de", "ada@web.gru\u0308n.de"],
        ["bo@shop.co.uk\u00e9", "bo@shop.co.uk\u00e9"],
        ["ada@shop.web.\u00fcber.de", "ada@shop.web.\u00fcber.de"],
        [
            "ada@x.co\u00e9,ada@x.co",
            `ada@x.co\u00e9,${link("mailto:ada@x.co", "ada@x.co")}`,
        ],
        [
            "ada@example.com\uc73c\ub85c",
            `${link("mailto:ada@example.com", "ada@example.com")}\uc73c\ub85c`,
        ],
        ["mail ada@x.com!", `mail ${link("mailto:ada@x.com", "ada@x.com")}!`],
        [
            "a?bcc=b%40c@x.com",
            link("mailto:a%3Fbcc%3Db%2540c@x.com", "a?bcc=b%40c@x.com"),
        ],
        ["o'neil@x.com", link("mailto:o&#39;neil@x.com", "o&#39;neil@x.com")],
        ["http://user:pw@example.com", "http://user:pw@example.com"],
        ["https://a.com/?to=b@x.com", link("https://a.com/?to=b@x.com")],
        [
            "https://localhost/?n=https://a.com https://a.com",
            `https://localhost/?n=https://a.com ${link("https://a.com")}`,
        ],
        ["line\r\n\ttwo", "line\r\n\ttwo"],
        [
            "详情见https://a.com/path。然后",
            `详情见${link("https://a.com/path")}。然后`,
        ],
        ["（see https://a.com/x！）", `（see ${link("https://a.com/x")}！）`],
        ["«https://a.com/x…»", `«${link("https://a.com/x")}…»`],
        [
            "詳しくはhttps://example.comをご覧ください",
            `詳しくは${link("https://example.com")}をご覧ください`,
        ],
        [
            "请访问 https://example.com查看详情",
            `请访问 ${link("https://example.com")}查看详情`,
        ],
        [
            "https://example.com는 좋아요",
            `${link("https://example.com")}는 좋아요`,
        ],
        [
            "Read https://example.com—it is good",
            `Read ${link("https://example.com")}—it is good`,
        ],
        ["**https://a.com**", `**${link("https://a.com")}**`],
        ["*https://a.com*", `*${link("https://a.com")}*`],
        ["https://a.com's site", `${link("https://a.com")}&#39;s site`],
        ["https://a.com-", `${link("https://a.com")}-`],
        ["{https://a.com}", `{${link("https://a.com")}}`],
        ["https://a.com…and", `${link("https://a.com")}…and`],
        ["**ada@x.com**", `**${link("mailto:ada@x.com", "ada@x.com")}**`],
    ])("links %j", (text, expected) => {
        expect(linkifyText(text)).toBe(expected);
    });

    it("adds the target and rel", () => {
        expect(linkifyText({ text: "a@x.com", rel: "nofollow  ugc" })).toBe(
            '<a href="mailto:a@x.com" rel="nofollow ugc">a@x.com</a>',
        );
        expect(
            linkifyText({
                text: "https://a.com",
                target: '"><x',
                rel: "noopener",
            }),
        ).toBe(
            '<a href="https://a.com" target="&quot;&gt;&lt;x" rel="noopener noreferrer">https://a.com</a>',
        );
    });

    it("writes only links with a safe address for hostile text", () => {
        const html = linkifyText(
            '<script>x</script> <a href="javascript:1">http://a.com/<b> &amp; a@b.co"> vbscript:x http://[::1]',
        );

        expect(listElements(parseHtml(html))).toEqual([
            "a http://a.com/",
            "a mailto:a@b.co",
        ]);
        expect(sanitizeHtml(html)).toBe(html);
    });
});

/** Each element as its name and address. */
function listElements(nodes: HtmlNodeType[]): string[] {
    return nodes.flatMap((node) =>
        node.type === "element"
            ? [
                  `${node.name} ${node.attributes.href}`,
                  ...listElements(node.children),
              ]
            : [],
    );
}

describe("linkifyText with other scripts after an address", () => {
    it.each([
        ["请访问", "https://a.com", "https://a.com", "下载2.0版本"],
        ["官网", "www.example.com", "https://www.example.com", "欢迎访问.谢谢"],
        ["", "https://www.naver.com", "https://www.naver.com", "에서.확인"],
        ["詳しくは", "https://a.com", "https://a.com", "をご覧ください.以上"],
        ["ไปที่", "https://a.com", "https://a.com", "เพื่อดู.ครับ"],
        ["زوروا", "https://a.com", "https://a.com", "للمزيد.شكرا"],
        ["请发到 ", "ada@a.com", "mailto:ada@a.com", "索取2.0版本"],
    ])("links %j%s only", (before, address, href, after) => {
        expect(linkifyText(before + address + after)).toBe(
            `${before}${link(href, address)}${after}`,
        );
    });
});
