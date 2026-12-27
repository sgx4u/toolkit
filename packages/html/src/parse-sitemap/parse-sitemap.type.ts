import type { sitemapChangeFrequencies } from "../constants/sitemap.constant.js";

export type SitemapUrlType = {
    /** The address of the page. */
    url: string;

    /** When the page changed, as a W3C date such as `2026-12-01`. */
    lastModified?: string;

    /** How often the page is likely to change. */
    changeFrequency?: (typeof sitemapChangeFrequencies)[number];

    /** How much the page matters among those of its site, from 0 to 1. */
    priority?: number;

    /** The page in other languages, written as `xhtml:link` elements. */
    alternates?: {
        /** The `hreflang` value, such as `de-CH` or `x-default`. */
        language: string;
        /** The address of the page in that language. */
        url: string;
    }[];

    /** The addresses of the images on the page. */
    images?: string[];
};

export type SitemapIndexEntryType = {
    /** The address of a sitemap. */
    url: string;

    /** When that sitemap changed, as a W3C date. */
    lastModified?: string;
};

export type SitemapType =
    | { type: "sitemap"; urls: SitemapUrlType[] }
    | { type: "sitemapIndex"; sitemaps: SitemapIndexEntryType[] };
