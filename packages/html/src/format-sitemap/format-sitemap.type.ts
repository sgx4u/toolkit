import type { SitemapUrlType } from "../parse-sitemap/parse-sitemap.type.js";

export type SitemapUrlInputType = Omit<SitemapUrlType, "lastModified"> & {
    /**
     * When the page changed: a W3C date such as `2026-12-01` or
     * `2026-12-01T10:30:00+05:30`, or a `Date`.
     */
    lastModified?: string | Date;
};
