export type SitemapIndexEntryInputType = {
    /** The address of a sitemap. */
    url: string;

    /**
     * When that sitemap changed: a W3C date such as `2026-12-01` or
     * `2026-12-01T10:30:00+05:30`, or a `Date`.
     */
    lastModified?: string | Date;
};
