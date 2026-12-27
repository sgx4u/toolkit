import { describe, expect, it } from "vitest";
import { extractHtmlLinks } from "./extract-html-links.js";

const baseUrl = "https://a.com/docs/page";

/** The addresses of the links. */
function listUrls(html: string, base?: string): string[] {
    return extractHtmlLinks(
        base === undefined ? html : { html, baseUrl: base },
    ).map(({ url }) => url);
}

describe("extractHtmlLinks", () => {
    it("gives the links of a and area in document order", () => {
        expect(
            extractHtmlLinks(
                '<p><a href="/a" rel="NoFollow  noopener">A</a></p><map><area href="/b" alt="B"></map><a href="/c">C</a>',
            ),
        ).toEqual([
            { url: "/a", text: "A", rel: ["nofollow", "noopener"] },
            { url: "/b", text: "B", rel: [] },
            { url: "/c", text: "C", rel: [] },
        ]);
    });

    it("lists only elements with an address of their own", () => {
        expect(
            extractHtmlLinks(
                '<a name=top>x</a><a href>y</a><a href=" ">z</a><link href=/s.css><img src=/i.png><form action=/f></form>',
            ),
        ).toEqual([]);
    });

    it("reads the text as a reader sees it", () => {
        const [link] = extractHtmlLinks(
            '<a href=/a>\r\n  <div>Caf&eacute;\tmenu</div><p>and&nbsp; <b>pri</b>ces</p><script>x()</script><svg><title>icon</title></svg><img src=i alt="no"></a>',
        );

        expect(link!.text).toBe("Café menu and prices");
    });

    it("takes the alt of pictures when there is no text", () => {
        expect(
            extractHtmlLinks(
                '<a href=/a> <img src=l.png alt=" Home\n page "> </a><a href=/b><picture><img alt=""></picture></a><a href=/c><span><img alt=New></span> <img alt=York></a>',
            ).map(({ text }) => text),
        ).toEqual(["Home page", "", "New York"]);
    });

    it("keeps an address as written without baseUrl", () => {
        expect(
            listUrls(
                '<base href="https://b.com/"><a href=" ../a?x=1&amp;y=2 "></a><a href=#top></a><a href=mailto:a@b.com></a><a href=tel:+123></a><a href="javascript:x()"></a><a href="HTTP://A.com"></a>',
            ),
        ).toEqual([
            "../a?x=1&y=2",
            "#top",
            "mailto:a@b.com",
            "tel:+123",
            "javascript:x()",
            "HTTP://A.com",
        ]);
    });

    it("resolves against baseUrl", () => {
        expect(
            listUrls(
                '<a href="../a"></a><a href=#top></a><a href=//c.com></a><a href=mailto:a@b.com></a><a href="HTTP://A.com"></a>',
                baseUrl,
            ),
        ).toEqual([
            "https://a.com/a",
            "https://a.com/docs/page#top",
            "https://c.com/",
            "mailto:a@b.com",
            "http://a.com/",
        ]);
    });

    it("applies the first base element, also to earlier links", () => {
        const html =
            '<a href=a></a><template><base href=/t/></template><base target=_blank><base href="/b/"><base href=/c/><a href=d></a>';

        expect(listUrls(html, baseUrl)).toEqual([
            "https://a.com/b/a",
            "https://a.com/b/d",
        ]);
    });

    it("leaves out an address that is no URL", () => {
        const html = '<a href="http://[bad">x</a><a href=/ok>y</a>';

        expect(listUrls(html)).toEqual(["/ok"]);
        expect(listUrls(html, baseUrl)).toEqual(["https://a.com/ok"]);
    });

    it("keeps addresses as written when baseUrl is not a URL", () => {
        expect(listUrls("<a href=a></a>", "/docs")).toEqual(["a"]);
        const html = '<base href="https://c.com/"><a href=a></a>';
        expect(listUrls(html, "b.com")).toEqual(["a"]);
    });

    it("skips comments, scripts and templates", () => {
        expect(
            listUrls(
                '<!-- <a href=/1> --><script>"<a href=/2>"</script><template><a href=/3></a></template><noscript><a href=/4></a></noscript><textarea><a href=/5></textarea><svg><a href=/6><text>S</text></a></svg>',
            ),
        ).toEqual(["/6"]);
    });

    it("ends an anchor where the next one starts", () => {
        expect(extractHtmlLinks("<a href=/a>one <a href=/b>two")).toEqual([
            { url: "/a", text: "one", rel: [] },
            { url: "/b", text: "two", rel: [] },
        ]);
    });

    it("keeps the text of an anchor in a table of a link to itself", () => {
        expect(
            extractHtmlLinks(
                "<a href=/a>out<table><tr><td><a href=/b>in</a></table></a>",
            ).map(({ text }) => text),
        ).toEqual(["out", "in"]);
    });

    it("lists a link that repeats each time", () => {
        expect(listUrls("<a href=/a></a><a href=/a></a>")).toEqual([
            "/a",
            "/a",
        ]);
    });
});
