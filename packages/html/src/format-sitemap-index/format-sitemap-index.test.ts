import { describe, expect, it } from "vitest";
import { parseSitemap } from "../parse-sitemap/parse-sitemap.js";
import { formatSitemapIndex } from "./format-sitemap-index.js";

const start =
    '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

describe("formatSitemapIndex", () => {
    it("writes an index", () => {
        expect(formatSitemapIndex([{ url: "https://a.com/s1.xml" }])).toBe(
            `${start}<sitemap><loc>https://a.com/s1.xml</loc></sitemap>\n</sitemapindex>\n`,
        );
        expect(formatSitemapIndex([])).toBe(`${start}</sitemapindex>\n`);
    });

    it("is read back, with only the fields of an index", () => {
        const entry = {
            url: "https://a.com/s1.xml",
            lastModified: new Date(0),
            priority: 1,
        };

        expect(parseSitemap(formatSitemapIndex([entry]))).toEqual({
            type: "sitemapIndex",
            sitemaps: [
                {
                    url: "https://a.com/s1.xml",
                    lastModified: "1970-01-01T00:00:00.000Z",
                },
            ],
        });
    });

    it("refuses a bad entry and names it", () => {
        expect(() => formatSitemapIndex([{ url: "s1.xml" }])).toThrow(
            'formatSitemapIndex: sitemaps[0].url must be an absolute http(s) URL, received "s1.xml"',
        );
        expect(() =>
            formatSitemapIndex([
                { url: "https://a.com/1" },
                { url: "https://a.com/2", lastModified: "2026-02-30" },
            ]),
        ).toThrow(/^formatSitemapIndex: sitemaps\[1\]\.lastModified must be/);
    });

    it("writes at most 50,000 sitemaps", () => {
        expect(() =>
            formatSitemapIndex(
                Array<{ url: string }>(50_001).fill({ url: "https://a.com/" }),
            ),
        ).toThrow(
            "formatSitemapIndex: sitemaps must be at most 50000 entries, received 50001",
        );
    });
});
