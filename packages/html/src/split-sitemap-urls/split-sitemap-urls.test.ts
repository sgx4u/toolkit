import { describe, expect, it } from "vitest";
import { formatSitemap } from "../format-sitemap/format-sitemap.js";
import { splitSitemapUrls } from "./split-sitemap-urls.js";

/** The sizes of the lists. */
function countLists(lists: unknown[][]): number[] {
    return lists.map((list) => list.length);
}

describe("splitSitemapUrls", () => {
    it("gives no list for no URLs", () => {
        expect(splitSitemapUrls([])).toEqual([]);
    });

    it("splits by count, keeping the entries and their order", () => {
        const urls = Array.from({ length: 50_001 }, (_, id) => ({
            url: `https://a.com/${String(id)}`,
            id,
        }));
        const lists = splitSitemapUrls(urls);

        expect(countLists(lists)).toEqual([50_000, 1]);
        expect(lists[1]?.[0]).toBe(urls[50_000]);
        expect(countLists(splitSitemapUrls(urls.slice(1)))).toEqual([50_000]);
    });

    it("splits by the written bytes, so every list can be written", () => {
        const url = "https://a.com/";
        const urls = Array.from({ length: 11 }, () => ({
            url,
            alternates: [{ language: "é".repeat(5_000_000), url }],
        }));
        const lists = splitSitemapUrls(urls);

        expect(countLists(lists)).toEqual([5, 5, 1]);
        for (const list of lists) {
            expect(() => formatSitemap(list)).not.toThrow();
        }
        expect(() => formatSitemap(urls.slice(0, 6))).toThrow(RangeError);
    });

    it("throws the errors of an entry", () => {
        expect(() =>
            splitSitemapUrls([{ url: "https://a.com/" }, { url: "/b" }]),
        ).toThrow(/^splitSitemapUrls: urls\[1\]\.url must be/);
    });

    it("throws for an entry no sitemap can hold", () => {
        const url = "https://a.com/";

        expect(() =>
            splitSitemapUrls([
                {
                    url,
                    alternates: [{ language: "a".repeat(52_428_800), url }],
                },
            ]),
        ).toThrow(/^splitSitemapUrls: urls\[0\] must be at most/);
    });
});
