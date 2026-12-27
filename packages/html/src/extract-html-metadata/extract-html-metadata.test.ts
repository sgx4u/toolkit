import { describe, expect, it } from "vitest";
import { extractHtmlMetadata } from "./extract-html-metadata.js";

const page = `<!doctype html>
<html lang="en-GB"><head>
<title>Plain title</title>
<meta name="description" content="Plain">
<meta name="twitter:title" content="Twitter">
<meta property="og:title" content="  Open &amp;
 Graph ">
<meta property="og:description" content="">
<meta name="twitter:description" content="From Twitter">
<meta property="og:image" content="javascript:alert(1)">
<meta name="twitter:image" content="img/a.png">
<meta property="OG:Site_Name" content="Site">
<meta property="og:type" content="article">
<link rel="apple-touch-icon" href="/touch.png">
<link rel="shortcut ICON" href="//cdn.a.com/i.ico">
<link rel="canonical" href="?id=1">
</head><body><svg><title>Picture</title></svg></body></html>`;

describe("extractHtmlMetadata", () => {
    it("takes Open Graph, then Twitter, then plain tags", () => {
        expect(
            extractHtmlMetadata({
                html: page,
                baseUrl: "https://a.com/blog/post",
            }),
        ).toEqual({
            title: "Open & Graph",
            description: "From Twitter",
            image: "https://a.com/blog/img/a.png",
            siteName: "Site",
            canonicalUrl: "https://a.com/blog/post?id=1",
            icon: "https://cdn.a.com/i.ico",
            language: "en-GB",
            type: "article",
        });
    });

    it("keeps relative addresses without a base", () => {
        expect(extractHtmlMetadata(page)).toMatchObject({
            image: "img/a.png",
            canonicalUrl: "?id=1",
            icon: "//cdn.a.com/i.ico",
        });
    });

    it("gives {} for a page that says nothing", () => {
        expect(extractHtmlMetadata("")).toStrictEqual({});
        expect(extractHtmlMetadata("<p>x</p><meta content=y>")).toStrictEqual(
            {},
        );
        expect(
            extractHtmlMetadata('<title> </title><meta name="description">'),
        ).toStrictEqual({});
    });

    it("reads the base of the page and the locale", () => {
        expect(
            extractHtmlMetadata({
                html: '<base href="/assets/"><link rel=icon href=i.png><meta property=og:locale content=pt_BR><meta property=og:url content=https://b.com/x>',
                baseUrl: "https://a.com/p",
            }),
        ).toEqual({
            icon: "https://a.com/assets/i.png",
            language: "pt-BR",
            canonicalUrl: "https://b.com/x",
        });
    });

    it("passes over addresses that are not web addresses", () => {
        const html =
            '<base href="javascript:x"><link rel=icon href="data:image/png;base64,AA"><meta property=og:url content=" JaVa&#9;ScRiPt:x"><meta property=og:image content="a.png">';

        expect(
            extractHtmlMetadata({ html, baseUrl: "https://a.com" }),
        ).toStrictEqual({ image: "https://a.com/a.png" });
        expect(extractHtmlMetadata(html)).toStrictEqual({ image: "a.png" });
    });

    it("does not take a meta tag for another tag", () => {
        expect(
            extractHtmlMetadata(
                "<meta name=icon content=x.png><meta name=base content=https://b.com><meta name=title content=M><title>T</title><link rel=icon href=i.png>",
            ),
        ).toEqual({ title: "T", icon: "i.png" });
    });

    it("passes over an address that cannot be read", () => {
        expect(
            extractHtmlMetadata({
                html: '<base href="http://[bad"><meta property=og:image content="http://[bad"><meta name=twitter:image content=a.png>',
                baseUrl: "https://a.com/p",
            }),
        ).toEqual({ image: "https://a.com/a.png" });
    });

    it("keeps an address as written for a base that is not one", () => {
        expect(
            extractHtmlMetadata({
                html: "<link rel=icon href=i.png>",
                baseUrl: "not a url",
            }),
        ).toEqual({ icon: "i.png" });
        expect(
            extractHtmlMetadata({
                html: '<base href="https://c.com/"><link rel=icon href=i.png>',
                baseUrl: "",
            }),
        ).toEqual({ icon: "i.png" });
    });

    it("passes over a very long base of the page", () => {
        const html = `<base href="https://b.com/${"a".repeat(2000)}/"><meta property="og:image" content="c.png">`;

        expect(
            extractHtmlMetadata({ html, baseUrl: "https://a.com/p" }),
        ).toEqual({ image: "https://a.com/c.png" });
    });
});

/** A JSON-LD block of the page. */
function jsonLd(value: unknown): string {
    return `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
}

describe("extractHtmlMetadata authors, dates and feeds", () => {
    it("takes meta tags before JSON-LD", () => {
        const html = `${jsonLd({ "@type": "Article", author: "J", datePublished: "j", dateModified: "m" })}<meta name=author content=Meta><meta property=article:published_time content=2026-01-02T03:04:05Z>`;

        expect(extractHtmlMetadata(html)).toStrictEqual({
            author: "Meta",
            publishedTime: "2026-01-02T03:04:05Z",
            modifiedTime: "m",
        });
    });

    it("passes over a profile address as an author", () => {
        expect(
            extractHtmlMetadata(
                "<meta property=article:author content=https://a.com/ada><meta name=author content=Ada>",
            ),
        ).toEqual({ author: "Ada" });
    });

    it("reads a graph with several authors and references", () => {
        const html = jsonLd({
            "@graph": [
                { "@type": "WebPage", author: "no", datePublished: "no" },
                {
                    "@type": ["NewsArticle"],
                    author: [
                        { "@id": "#ada" },
                        { name: "Bo &amp; Co" },
                        "https://a.com",
                        null,
                    ],
                    datePublished: "2026",
                },
                { "@type": "Person", "@id": "#ada", name: "Ada" },
            ],
        });

        expect(extractHtmlMetadata(html)).toEqual({
            author: "Ada, Bo & Co",
            publishedTime: "2026",
        });
    });

    it("passes over broken and unrelated JSON-LD", () => {
        const html = `<script type="application/ld+json">{oops</script>${jsonLd(null)}${jsonLd(
            [
                { "@type": "JobPosting", author: "no" },
                {
                    "@type": "BlogPosting",
                    author: { name: 5 },
                    datePublished: 1,
                },
            ],
        )}`;

        expect(extractHtmlMetadata(html)).toEqual({});
    });

    it("does not take a meta tag for a feed link", () => {
        expect(
            extractHtmlMetadata('<meta name="<feed>" content=x>'),
        ).toStrictEqual({});
    });

    it("lists each feed once", () => {
        expect(
            extractHtmlMetadata({
                html: '<link rel="alternate" type="application/rss+xml" title=" My  feed " href="/rss"><link rel=alternate type="Application/Atom+XML; charset=utf-8" href=atom><link rel=alternate type=application/feed+json href=/rss><link rel=alternate hreflang=fr href=/fr><link rel="alternate stylesheet" type=text/css href=a.css><link rel=alternate type=application/rss+xml href="javascript:x">',
                baseUrl: "https://a.com/p/",
            }).feeds,
        ).toStrictEqual([
            {
                url: "https://a.com/rss",
                title: "My feed",
                type: "application/rss+xml",
            },
            { url: "https://a.com/p/atom", type: "application/atom+xml" },
        ]);
    });
});
