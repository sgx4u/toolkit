import { writeSitemapDocument } from "../utils/sitemap-document.util.js";
import { writeSitemapUrlEntry } from "../utils/sitemap-writer.util.js";
import type { SitemapUrlInputType } from "./format-sitemap.type.js";

/**
 * Writes a sitemap of pages, in the XML of the sitemap protocol.
 *
 * Each `url` element is on its own line, with `loc`, `lastmod`, `changefreq`,
 * `priority`, the alternate languages and the images in that order. The
 * `xhtml` and `image` namespaces are declared only when used. URLs are written
 * as `URL.href`, a `Date` as `toISOString` writes it, and `priority` rounded to
 * 2 decimals. An empty list gives an empty `urlset`, so that the route of a
 * site without pages still answers, though the protocol's schema asks for at
 * least one `url`.
 *
 * @throws {RangeError} Naming the entry, when a URL is not an absolute `http`
 * or `https` URL or is 2,048 characters or longer as written; a date is not a
 * W3C date (`2026`, `2026-12`, `2026-12-01` or a date and time with a zone) of
 * a day that exists; a `changeFrequency` is not one of the protocol's words; a
 * `priority` is not from 0 to 1; a language is empty or has a control
 * character, a lone surrogate, `U+FFFE` or `U+FFFF`; or a page has more than
 * 1,000 images. Also for more than 50,000 URLs or more than 52,428,800 bytes,
 * which `splitSitemapUrls` avoids.
 *
 * @example
 * formatSitemap([{ url: "https://a.com/?a=1&b=2", lastModified: "2026-12-01" }]);
 * // '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>https://a.com/?a=1&amp;b=2</loc><lastmod>2026-12-01</lastmod></url>\n</urlset>\n'
 * @example
 * formatSitemap([{ url: "/about" }]);
 * // throws RangeError
 *
 * @see {@link parseSitemap}
 * @see {@link splitSitemapUrls}
 * @see {@link formatSitemapIndex}
 */
export function formatSitemap(urls: SitemapUrlInputType[]): string {
    return writeSitemapDocument(urls, {
        functionName: "formatSitemap",
        argument: "urls",
        rootName: "urlset",
        advice: "; split them with splitSitemapUrls",
        write: writeSitemapUrlEntry,
    });
}
