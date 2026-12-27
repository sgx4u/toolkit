/*
 * Cases shaped as the examples of https://www.sitemaps.org/protocol.html,
 * written for this package.
 */
import { describe, expect, it } from "vitest";
import { formatSitemap, formatSitemapIndex, parseSitemap } from "./index.js";

const open =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';

describe("the sitemap protocol", () => {
    it("reads entries with each optional tag and escaped URLs", () => {
        const text = `${open}
   <url>
      <loc>http://www.example.com/</loc>
      <lastmod>2005-01-01</lastmod>
      <changefreq>monthly</changefreq>
      <priority>0.8</priority>
   </url>
   <url>
      <loc>http://www.example.com/list?item=1&amp;sort=new</loc>
      <lastmod>2004-12-23T18:00:15+00:00</lastmod>
   </url>
</urlset>`;
        const entries = [
            {
                url: "http://www.example.com/",
                lastModified: "2005-01-01",
                changeFrequency: "monthly" as const,
                priority: 0.8,
            },
            {
                url: "http://www.example.com/list?item=1&sort=new",
                lastModified: "2004-12-23T18:00:15+00:00",
            },
        ];

        expect(parseSitemap(text)).toEqual({ type: "sitemap", urls: entries });
        expect(parseSitemap(formatSitemap(entries))).toEqual({
            type: "sitemap",
            urls: entries,
        });
    });

    it("escapes a URL with a letter outside ASCII and an &", () => {
        expect(
            formatSitemap([{ url: "http://www.example.com/ümlat.php&q=name" }]),
        ).toContain(
            "<loc>http://www.example.com/%C3%BCmlat.php&amp;q=name</loc>",
        );
    });

    it("reads and writes an index", () => {
        const sitemaps = [
            {
                url: "http://www.example.com/sitemap1.xml.gz",
                lastModified: "2004-10-01T18:23:17+00:00",
            },
            {
                url: "http://www.example.com/sitemap2.xml.gz",
                lastModified: "2005-01-01",
            },
        ];

        expect(parseSitemap(formatSitemapIndex(sitemaps))).toEqual({
            type: "sitemapIndex",
            sitemaps,
        });
    });
});
