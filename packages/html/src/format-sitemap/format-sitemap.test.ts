import { describe, expect, it } from "vitest";
import { parseSitemap } from "../parse-sitemap/parse-sitemap.js";
import { formatSitemap } from "./format-sitemap.js";
import type { SitemapUrlInputType } from "./format-sitemap.type.js";

const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n';
const namespace = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

/** The written line of one page. */
function writeLine(entry: Partial<SitemapUrlInputType>): string {
    return (
        formatSitemap([{ url: "https://a.com/", ...entry }]).split("\n")[2] ??
        ""
    );
}

describe("formatSitemap", () => {
    it("writes a sitemap", () => {
        expect(
            formatSitemap([
                { url: "https://a.com/?a=1&b=2", lastModified: "2026-12-01" },
            ]),
        ).toBe(
            `${declaration}<urlset ${namespace}>\n<url><loc>https://a.com/?a=1&amp;b=2</loc><lastmod>2026-12-01</lastmod></url>\n</urlset>\n`,
        );
    });

    it("writes an empty urlset for no pages", () => {
        expect(formatSitemap([])).toBe(
            `${declaration}<urlset ${namespace}>\n</urlset>\n`,
        );
    });

    it("writes the fields in the order of the schema", () => {
        expect(
            formatSitemap([
                {
                    images: ["https://a.com/a b.jpg"],
                    alternates: [{ language: "de", url: "https://a.com/de" }],
                    priority: 0.456,
                    changeFrequency: "daily",
                    lastModified: new Date("2026-12-01T10:00:00+05:30"),
                    url: "https://ü.com",
                },
            ]),
        ).toBe(
            `${declaration}<urlset ${namespace} xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n<url><loc>https://xn--tda.com/</loc><lastmod>2026-12-01T04:30:00.000Z</lastmod><changefreq>daily</changefreq><priority>0.46</priority><xhtml:link rel="alternate" hreflang="de" href="https://a.com/de"/><image:image><image:loc>https://a.com/a%20b.jpg</image:loc></image:image></url>\n</urlset>\n`,
        );
    });

    it("leaves out empty lists and their namespaces", () => {
        expect(formatSitemap([{ url: "https://a.com/", images: [] }])).toBe(
            formatSitemap([{ url: "https://a.com/", alternates: [] }]),
        );
    });

    it("is read back as the same entries", () => {
        const urls = [
            {
                url: "https://a.com/?q=%22&x=<y>".replace("<y>", "%3Cy%3E"),
                lastModified: "2026-12-01T10:30:15.5+05:30",
                changeFrequency: "never" as const,
                priority: 0,
                alternates: [{ language: 'x"<&', url: "https://a.com/x" }],
                images: ["https://a.com/1.png", "https://a.com/2.png"],
            },
            { url: "http://b.com/" },
        ];

        expect(parseSitemap(formatSitemap(urls))).toEqual({
            type: "sitemap",
            urls,
        });
    });

    it.each([
        "2026",
        "2026-12",
        "2026-12-31",
        "2024-02-29",
        "2000-02-29",
        "2026-12-01T23:59Z",
        "2026-12-01T00:00:00-14:00",
    ])("accepts the date %s", (lastModified) => {
        expect(writeLine({ lastModified })).toContain(
            `<lastmod>${lastModified}</lastmod>`,
        );
    });

    it.each([
        "2026-02-30",
        "1900-02-29",
        "2026-04-31",
        "2026-13-01",
        "2026-00-01",
        "2026-12-00",
        "2026-12-01T10:00",
        "2026-12-01T24:00Z",
        "2026-12-01T10:60Z",
        "2026-12-01T10:00:60Z",
        "2026-12-01T10:00+24:00",
        "2026-12-01T10:00+01:60",
        "2026-12-01 10:00Z",
        "01-12-2026",
        "",
        new Date(Number.NaN),
        new Date(8e15),
    ])("refuses the date %s", (lastModified) => {
        expect(() => writeLine({ lastModified })).toThrow(
            /^formatSitemap: urls\[0\]\.lastModified must be a W3C date/,
        );
    });

    it.each<[string, Partial<SitemapUrlInputType>]>([
        ["url", { url: "/about" }],
        ["url", { url: "mailto:a@a.com" }],
        ["url", { url: `https://a.com/${"a".repeat(2034)}` }],
        ["changeFrequency", { changeFrequency: "often" as "daily" }],
        ["priority", { priority: 1.1 }],
        ["priority", { priority: -0.1 }],
        ["priority", { priority: Number.NaN }],
        [
            "alternates\\[0\\]\\.language",
            { alternates: [{ language: "", url: "https://a.com/" }] },
        ],
        [
            "alternates\\[0\\]\\.url",
            { alternates: [{ language: "de", url: "/de" }] },
        ],
        [
            "alternates\\[0\\]\\.language",
            { alternates: [{ language: "de\u0000", url: "https://a.com/" }] },
        ],
        ...["\uD800", "\uFFFE", "\uFFFF"].map(
            (language): [string, Partial<SitemapUrlInputType>] => [
                "alternates\\[0\\]\\.language",
                { alternates: [{ language, url: "https://a.com/" }] },
            ],
        ),
        ["images\\[0\\]", { images: ["a.jpg"] }],
        ["images", { images: Array(1001).fill("https://a.com/") as string[] }],
    ])("refuses a bad %s", (field, entry) => {
        expect(() => writeLine(entry)).toThrow(
            new RegExp(`^formatSitemap: urls\\[0\\]\\.${field} must be`),
        );
    });

    it("accepts a URL of 2,047 characters and 1,000 images", () => {
        expect(
            writeLine({
                url: `https://a.com/${"a".repeat(2033)}`,
                images: Array<string>(1000).fill("https://a.com/i"),
            }),
        ).toContain("<image:loc>");
    });

    it("writes a page with 150,000 alternates", () => {
        const url = "https://a.com/";
        const alternates = Array.from({ length: 150_000 }, () => ({
            language: "de",
            url,
        }));

        expect(writeLine({ alternates }).split("<xhtml:link ")).toHaveLength(
            150_001,
        );
    });

    it("writes at most 50,000 URLs", () => {
        const urls = Array<SitemapUrlInputType>(50_000).fill({
            url: "https://a.com/",
        });

        expect(formatSitemap(urls).split("\n")).toHaveLength(50_004);
        expect(() =>
            formatSitemap([...urls, { url: "https://a.com/" }]),
        ).toThrow(
            "formatSitemap: urls must be at most 50000 entries, received 50001; split them with splitSitemapUrls",
        );
    });

    it("writes at most 52,428,800 bytes", () => {
        const url = "https://a.com/";
        const measure = (length: number) =>
            new TextEncoder().encode(
                formatSitemap([
                    {
                        url,
                        alternates: [{ language: "é".repeat(length), url }],
                    },
                ]),
            ).length;
        const overhead = measure(1) - 2;
        const length = Math.floor((52_428_800 - overhead) / 2);

        expect(measure(length)).toBeLessThanOrEqual(52_428_800);
        expect(() => measure(length + 1)).toThrow(
            /^formatSitemap: urls must be at most 52428800 bytes .* splitSitemapUrls$/,
        );
    });
});
