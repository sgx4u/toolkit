import { describe, expect, it } from "vitest";
import { parseSitemap } from "./parse-sitemap.js";

/** Reads a urlset with the given content of one `url`. */
function readUrl(content: string): unknown {
    const sitemap = parseSitemap(`<urlset><url>${content}</url></urlset>`);

    return sitemap?.type === "sitemap" ? sitemap.urls[0] : sitemap;
}

const location = "<loc>https://a.com/</loc>";

describe("parseSitemap", () => {
    it("reads a sitemap", () => {
        expect(
            parseSitemap(
                "<urlset><url><loc> https://a.com/?a=1&amp;b=2 </loc><priority>0.8</priority></url></urlset>",
            ),
        ).toEqual({
            type: "sitemap",
            urls: [{ url: "https://a.com/?a=1&b=2", priority: 0.8 }],
        });
    });

    it("reads every field and the extensions", () => {
        expect(
            parseSitemap(`
                \uFEFF<?xml version="1.0" encoding="UTF-8"?>
                <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
                    <url>
                        <loc><![CDATA[https://A.com]]></loc>
                        <lastmod>
                            2026-12-01
                        </lastmod>
                        <changefreq> Weekly </changefreq>
                        <priority>1.0</priority>
                        <xhtml:link rel="alternate" hreflang="de" href="https://a.com/de" />
                        <xhtml:link hreflang="x-default" href="https://a.com/" />
                        <xhtml:link rel="canonical" hreflang="fr" href="https://a.com/fr" />
                        <xhtml:link rel="alternate" href="https://a.com/no-language" />
                        <xhtml:link rel="alternate" hreflang="it" href="/it" />
                        <image:image><image:loc>https://a.com/1.jpg</image:loc></image:image>
                        <image:image><image:loc>2.jpg</image:loc></image:image>
                    </url>
                </urlset>
            `),
        ).toEqual({
            type: "sitemap",
            urls: [
                {
                    url: "https://a.com/",
                    lastModified: "2026-12-01",
                    changeFrequency: "weekly",
                    priority: 1,
                    alternates: [
                        { language: "de", url: "https://a.com/de" },
                        { language: "x-default", url: "https://a.com/" },
                    ],
                    images: ["https://a.com/1.jpg"],
                },
            ],
        });
    });

    it("reads an index", () => {
        expect(
            parseSitemap(
                "<sitemapindex><sitemap><loc>https://a.com/1.xml</loc><lastmod>yesterday</lastmod></sitemap><sitemap><loc>2.xml</loc></sitemap><sitemap/></sitemapindex>",
            ),
        ).toEqual({
            type: "sitemapIndex",
            sitemaps: [
                { url: "https://a.com/1.xml", lastModified: "yesterday" },
            ],
        });
    });

    it("reads a prefixed root, with the same prefix inside", () => {
        expect(
            parseSitemap(
                "<s:urlset><s:url><s:loc>https://a.com/</s:loc><s:priority>0</s:priority></s:url><url><loc>https://b.com/</loc></url></s:urlset>",
            ),
        ).toEqual({
            type: "sitemap",
            urls: [{ url: "https://a.com/", priority: 0 }],
        });
    });

    it.each([
        "<priority>2</priority>",
        "<priority>-0.1</priority>",
        "<priority>high</priority>",
        "<priority></priority>",
        "<changefreq>sometimes</changefreq>",
        "<lastmod> </lastmod>",
    ])("leaves out %s", (content) => {
        expect(readUrl(location + content)).toEqual({ url: "https://a.com/" });
    });

    it("skips entries without an absolute http URL", () => {
        for (const content of ["", "<loc>/a</loc>", "<loc>ftp://a.com</loc>"]) {
            expect(readUrl(content)).toBeUndefined();
        }
    });

    it.each(["<urlset/>", "<urlset></urlset>", "<urlset><url/></urlset>"])(
        "gives no URLs for %s",
        (text) => {
            expect(parseSitemap(text)).toEqual({ type: "sitemap", urls: [] });
        },
    );

    it("reads plain text", () => {
        expect(
            parseSitemap(
                "\n\nhttps://a.com/1\r\n  http://a.com/2  \rnot a URL\nhttps://a.com/3 is down\n/4\n",
            ),
        ).toEqual({
            type: "sitemap",
            urls: [{ url: "https://a.com/1" }, { url: "http://a.com/2" }],
        });
    });

    it.each([
        "",
        " \n ",
        "Not found",
        '{"error":"404"}',
        "<html/>",
        "<urlset>",
        "<feed></feed>",
        "<a:b:urlset/>",
        "<myurlset/>",
        `${"<a>".repeat(100_000)}${"</a>".repeat(100_000)}`,
    ])("gives undefined for %#", (text) => {
        expect(parseSitemap(text)).toBeUndefined();
    });

    it("refuses more than 52,428,800 characters", () => {
        const start = "https://a.com/\n";

        expect(
            parseSitemap(start + "\n".repeat(52_428_800 - start.length)),
        ).toBeDefined();
        expect(
            parseSitemap(start + "\n".repeat(52_428_801 - start.length)),
        ).toBeUndefined();
    });

    it("returns more than 50,000 entries", () => {
        const sitemap = parseSitemap("https://a.com/\n".repeat(50_001));

        expect(sitemap?.type === "sitemap" && sitemap.urls.length).toBe(50_001);
    });
});
