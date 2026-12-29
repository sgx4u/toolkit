import {
    maximumSitemapBytes,
    maximumSitemapEntries,
} from "../constants/sitemap.constant.js";
import type { SitemapUrlInputType } from "../format-sitemap/format-sitemap.type.js";
import {
    writeSitemapHeader,
    writeSitemapUrlEntry,
} from "../utils/sitemap-writer.util.js";

/**
 * Splits the pages of a large site into lists that each fit in one sitemap.
 *
 * The lists are filled in order, up to 50,000 URLs or 52,428,800 bytes as
 * `formatSitemap` writes them, so a page with many alternates or images counts
 * for what it takes. Room is kept for both extension namespaces in every list.
 * The lists hold the entries given, not copies, and an empty list gives `[]`.
 *
 * @throws {RangeError} For an entry that `formatSitemap` would refuse.
 *
 * @example
 * splitSitemapUrls([]);
 * // []
 * @example
 * const urls = Array.from({ length: 50_001 }, (_, id) => ({ url: `https://a.com/${id}` }));
 * splitSitemapUrls(urls).map((list) => list.length);
 * // [50000, 1]
 *
 * @see {@link formatSitemap}
 * @see {@link formatSitemapIndex}
 */
export function splitSitemapUrls<Url extends SitemapUrlInputType>(
    urls: Url[],
): Url[][] {
    const header = writeSitemapHeader("urlset", {
        hasAlternates: true,
        hasImages: true,
    });
    const room = maximumSitemapBytes - header.length - "</urlset>\n".length;
    const lists: Url[][] = [];
    let list: Url[] = [];
    let byteLength = 0;
    for (const [index, url] of urls.entries()) {
        const written = writeSitemapUrlEntry(url, {
            functionName: "splitSitemapUrls",
            argument: `urls[${String(index)}]`,
        });
        if (written.byteLength > room) {
            throw new RangeError(
                `splitSitemapUrls: urls[${String(index)}] must be at most ${String(room)} bytes when written, received ${String(written.byteLength)}`,
            );
        }
        if (
            list.length === 0 ||
            list.length === maximumSitemapEntries ||
            byteLength + written.byteLength > room
        ) {
            list = [];
            lists.push(list);
            byteLength = 0;
        }

        list.push(url);
        byteLength += written.byteLength;
    }

    return lists;
}
