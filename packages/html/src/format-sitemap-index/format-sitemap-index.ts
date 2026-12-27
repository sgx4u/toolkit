import { writeSitemapDocument } from "../utils/sitemap-document.util.js";
import { writeSitemapIndexEntry } from "../utils/sitemap-writer.util.js";
import type { SitemapIndexEntryInputType } from "./format-sitemap-index.type.js";

/**
 * Writes a sitemap index, which lists the sitemaps of a site that has more
 * than one.
 *
 * Each `sitemap` element is on its own line, with `loc` and then `lastmod`.
 * URLs are written as `URL.href` and a `Date` as `toISOString` writes it. An
 * empty list gives an empty `sitemapindex`, though the protocol's schema asks
 * for at least one `sitemap`.
 *
 * @throws {RangeError} Naming the entry, when a URL is not an absolute `http`
 * or `https` URL or is 2,048 characters or longer as written, or a date is not
 * a W3C date of a day that exists. Also for more than 50,000 sitemaps or more
 * than 52,428,800 bytes.
 *
 * @example
 * formatSitemapIndex([{ url: "https://a.com/s1.xml" }]);
 * // '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<sitemap><loc>https://a.com/s1.xml</loc></sitemap>\n</sitemapindex>\n'
 * @example
 * formatSitemapIndex([{ url: "s1.xml" }]);
 * // throws RangeError
 *
 * @see {@link formatSitemap}
 * @see {@link parseSitemap}
 */
export function formatSitemapIndex(
    sitemaps: SitemapIndexEntryInputType[],
): string {
    return writeSitemapDocument(sitemaps, {
        functionName: "formatSitemapIndex",
        argument: "sitemaps",
        rootName: "sitemapindex",
        advice: "",
        write: writeSitemapIndexEntry,
    });
}
