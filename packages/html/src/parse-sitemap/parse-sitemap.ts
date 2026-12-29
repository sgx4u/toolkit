import { findXmlElements, getXmlText, parseXml } from "@sgx4u/data-format";
import type { XmlElementNodeType } from "@sgx4u/data-format";
import {
    maximumSitemapBytes,
    sitemapChangeFrequencies,
} from "../constants/sitemap.constant.js";
import { parseHttpUrl } from "../utils/http-url.util.js";
import type {
    SitemapIndexEntryType,
    SitemapType,
    SitemapUrlType,
} from "./parse-sitemap.type.js";

const rootNamePattern = /^((?:[^:]*:)?)(urlset|sitemapindex)$/;

const decimalPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

/**
 * Reads a sitemap or a sitemap index, in XML or as plain text with one URL on
 * each line.
 *
 * In XML the root is `urlset` or `sitemapindex`, with or without a prefix,
 * which the elements of the protocol inside it share. The namespace is not
 * checked. Alternate languages are read from `xhtml:link` and images from
 * `image:image/image:loc`. Text that does not start with `<` is read as plain
 * text, where a line that is not a URL is skipped. A byte order mark and the
 * space around the text are left out first.
 *
 * URLs are given as `URL.href`, and an entry whose URL is not an absolute
 * `http` or `https` one is skipped. `lastModified` is the text of the file
 * without the space around it. The limits of `formatSitemap` are not applied,
 * so it refuses some of what is read here, such as a `lastmod` that is not a
 * W3C date, a URL of 2,048 characters or more, or more than 1,000 images. A
 * `changeFrequency` outside the protocol's words and a `priority` outside 0 to
 * 1 are left out. More than 50,000 entries are all returned. A compressed file
 * must be decompressed first.
 *
 * @returns `undefined` for XML that is not well formed or has another root,
 * for plain text with no URL, and for more than 52,428,800 characters. An
 * empty `urlset` gives `urls: []`.
 *
 * @example
 * parseSitemap("<urlset><url><loc> https://a.com/?a=1&amp;b=2 </loc><priority>0.8</priority></url></urlset>");
 * // { type: "sitemap", urls: [{ url: "https://a.com/?a=1&b=2", priority: 0.8 }] }
 * @example
 * parseSitemap("<html/>");
 * // undefined
 *
 * @see {@link formatSitemap}
 * @see {@link formatSitemapIndex}
 */
export function parseSitemap(text: string): SitemapType | undefined {
    if (text.length > maximumSitemapBytes) return undefined;
    const source = text.trim();

    return source.startsWith("<")
        ? readXmlSitemap(source)
        : readTextSitemap(source);
}

/** Reads a `urlset` or a `sitemapindex` document. */
function readXmlSitemap(source: string): SitemapType | undefined {
    const root = parseXml(source);
    const match = root && rootNamePattern.exec(root.name);
    if (!root || !match) return undefined;
    const [, prefix = "", name] = match;

    if (name === "urlset") {
        const urls: SitemapUrlType[] = [];
        for (const element of findXmlElements({
            element: root,
            path: `${prefix}url`,
        })) {
            const url = readUrlEntry(element, prefix);
            if (url !== undefined) urls.push(url);
        }

        return { type: "sitemap", urls };
    }

    const sitemaps: SitemapIndexEntryType[] = [];
    for (const element of findXmlElements({
        element: root,
        path: `${prefix}sitemap`,
    })) {
        const sitemap = readEntry(element, prefix);
        if (sitemap !== undefined) sitemaps.push(sitemap);
    }

    return { type: "sitemapIndex", sitemaps };
}

/** Reads one `url` element, or `undefined` when its URL cannot be used. */
function readUrlEntry(
    element: XmlElementNodeType,
    prefix: string,
): SitemapUrlType | undefined {
    const entry: SitemapUrlType | undefined = readEntry(element, prefix);
    if (entry === undefined) return undefined;

    const frequency = readText(element, `${prefix}changefreq`)?.toLowerCase();
    const changeFrequency = sitemapChangeFrequencies.find(
        (value) => value === frequency,
    );
    if (changeFrequency !== undefined) entry.changeFrequency = changeFrequency;

    const priority = readPriority(readText(element, `${prefix}priority`));
    if (priority !== undefined) entry.priority = priority;

    const alternates = readAlternates(element);
    if (alternates.length > 0) entry.alternates = alternates;

    const images = readImages(element);
    if (images.length > 0) entry.images = images;

    return entry;
}

/** Reads the URL and date that both kinds of entry have. */
function readEntry(
    element: XmlElementNodeType,
    prefix: string,
): SitemapIndexEntryType | undefined {
    const url = readUrl(readText(element, `${prefix}loc`));
    if (url === undefined) return undefined;
    const lastModified = readText(element, `${prefix}lastmod`);

    return lastModified ? { url, lastModified } : { url };
}

/** The trimmed text of the first element at a path. */
function readText(
    element: XmlElementNodeType,
    path: string,
): string | undefined {
    return getXmlText({ element, path })?.trim();
}

/** The `href` of an absolute `http` or `https` URL. */
function readUrl(text: string | undefined): string | undefined {
    return text === undefined ? undefined : parseHttpUrl(text)?.href;
}

/** A priority from 0 to 1. */
function readPriority(text: string | undefined): number | undefined {
    if (text === undefined || !decimalPattern.test(text)) return undefined;
    const priority = Number(text);

    return priority >= 0 && priority <= 1 ? priority : undefined;
}

/** The `xhtml:link` elements that give the page in another language. */
function readAlternates(
    element: XmlElementNodeType,
): NonNullable<SitemapUrlType["alternates"]> {
    const alternates: NonNullable<SitemapUrlType["alternates"]> = [];
    for (const { attributes } of findXmlElements({
        element,
        path: "xhtml:link",
    })) {
        const { rel = "alternate", hreflang, href } = attributes;
        const url = readUrl(href?.trim());
        if (rel === "alternate" && hreflang && url !== undefined) {
            alternates.push({ language: hreflang, url });
        }
    }

    return alternates;
}

/** The addresses of the `image:image` elements. */
function readImages(element: XmlElementNodeType): string[] {
    const images: string[] = [];
    for (const location of findXmlElements({
        element,
        path: "image:image/image:loc",
    })) {
        const url = readUrl(getXmlText(location).trim());
        if (url !== undefined) images.push(url);
    }

    return images;
}

/** Reads a plain text sitemap. */
function readTextSitemap(source: string): SitemapType | undefined {
    const urls: SitemapUrlType[] = [];
    for (const line of source.split(/\r\n|\r|\n/)) {
        const text = line.trim();
        const url = /\s/.test(text) ? undefined : readUrl(text);
        if (url !== undefined) urls.push({ url });
    }

    return urls.length === 0 ? undefined : { type: "sitemap", urls };
}
